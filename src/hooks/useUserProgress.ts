import { useCallback, useEffect, useState } from 'react';
import type {
  DiagnosticState,
  PacePresetId,
  QualificationConfig,
  StudyPaceSettings,
  UserProgressState,
} from '../data/types';

const VALID_PACE_PRESETS: PacePresetId[] = [
  '1w',
  '2w',
  '1m',
  '2m',
  '3m',
  'exam',
  'custom',
];

const DEFAULT_PACE: StudyPaceSettings = {
  preset: '2w',
  customDays: 21,
  dailyTopics: 1,
  dailyQuestions: 3,
};

function createDefaultState(): UserProgressState {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-12
  // 12月時点では次年度12月をデフォルト目標に設定して逆算計画を見やすくする
  const defaultTargetYear = currentMonth >= 12 ? currentYear + 1 : currentYear;

  return {
    diagnostic: {
      level: 'beginner',
      weakAreas: ['math', 'physics'],
      weeklyHours: '5_to_10',
      completedAt: null,
    },
    schedule: {
      targetYear: defaultTargetYear,
      startYear: currentYear,
      startMonth: currentMonth,
      completedMilestoneIds: [],
    },
    quiz: {
      attemptsByQuestion: {},
      wrongQuestionIds: [],
      totalAnsweredCount: 0,
      totalCorrectCount: 0,
    },
    completedTopicIds: [],
    pace: { ...DEFAULT_PACE },
  };
}

function loadStateFromStorage(storageKey: string): UserProgressState {
  const fallback = createDefaultState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;

    return {
      diagnostic: {
        level: parsed.diagnostic?.level ?? fallback.diagnostic.level,
        weakAreas: Array.isArray(parsed.diagnostic?.weakAreas)
          ? parsed.diagnostic.weakAreas
          : fallback.diagnostic.weakAreas,
        weeklyHours: parsed.diagnostic?.weeklyHours ?? fallback.diagnostic.weeklyHours,
        completedAt: parsed.diagnostic?.completedAt ?? null,
      },
      schedule: {
        targetYear:
          typeof parsed.schedule?.targetYear === 'number'
            ? parsed.schedule.targetYear
            : fallback.schedule.targetYear,
        startYear:
          typeof parsed.schedule?.startYear === 'number'
            ? parsed.schedule.startYear
            : fallback.schedule.startYear,
        startMonth:
          typeof parsed.schedule?.startMonth === 'number'
            ? parsed.schedule.startMonth
            : fallback.schedule.startMonth,
        completedMilestoneIds: Array.isArray(parsed.schedule?.completedMilestoneIds)
          ? parsed.schedule.completedMilestoneIds
          : [],
      },
      quiz: {
        attemptsByQuestion:
          parsed.quiz?.attemptsByQuestion &&
          typeof parsed.quiz.attemptsByQuestion === 'object'
            ? parsed.quiz.attemptsByQuestion
            : {},
        wrongQuestionIds: Array.isArray(parsed.quiz?.wrongQuestionIds)
          ? parsed.quiz.wrongQuestionIds
          : [],
        totalAnsweredCount:
          typeof parsed.quiz?.totalAnsweredCount === 'number'
            ? parsed.quiz.totalAnsweredCount
            : 0,
        totalCorrectCount:
          typeof parsed.quiz?.totalCorrectCount === 'number'
            ? parsed.quiz.totalCorrectCount
            : 0,
      },
      completedTopicIds: Array.isArray(parsed.completedTopicIds)
        ? parsed.completedTopicIds.filter((id): id is string => typeof id === 'string')
        : [],
      pace: {
        preset:
          parsed.pace?.preset && VALID_PACE_PRESETS.includes(parsed.pace.preset)
            ? parsed.pace.preset
            : DEFAULT_PACE.preset,
        customDays:
          typeof parsed.pace?.customDays === 'number' &&
          parsed.pace.customDays >= 1
            ? Math.min(365, Math.round(parsed.pace.customDays))
            : DEFAULT_PACE.customDays,
        dailyTopics:
          typeof parsed.pace?.dailyTopics === 'number' &&
          parsed.pace.dailyTopics >= 1
            ? Math.min(12, Math.round(parsed.pace.dailyTopics))
            : DEFAULT_PACE.dailyTopics,
        dailyQuestions:
          typeof parsed.pace?.dailyQuestions === 'number' &&
          parsed.pace.dailyQuestions >= 1
            ? Math.min(50, Math.round(parsed.pace.dailyQuestions))
            : DEFAULT_PACE.dailyQuestions,
      },
    };
  } catch {
    return fallback;
  }
}

export function useUserProgress(config: QualificationConfig) {
  const storageKey = `${config.storageKeyPrefix}_progress`;

  const [state, setState] = useState<UserProgressState>(() =>
    loadStateFromStorage(storageKey)
  );

  // 資格が切り替わったときに該当ストレージを読み込む
  useEffect(() => {
    setState(loadStateFromStorage(storageKey));
  }, [storageKey]);

  // 状態変更時に安全に localStorage へ保存
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // プライベートブラウジングや容量超過時はアプリを落とさず継続
    }
  }, [storageKey, state]);

  const saveDiagnostic = useCallback(
    (next: Omit<DiagnosticState, 'completedAt'>) => {
      setState((prev) => ({
        ...prev,
        diagnostic: {
          ...next,
          completedAt: new Date().toISOString(),
        },
      }));
    },
    []
  );

  const updateScheduleDates = useCallback(
    (patch: { targetYear?: number; startYear?: number; startMonth?: number }) => {
      setState((prev) => ({
        ...prev,
        schedule: {
          ...prev.schedule,
          ...patch,
        },
      }));
    },
    []
  );

  const toggleMilestone = useCallback((milestoneId: string) => {
    setState((prev) => {
      const exists = prev.schedule.completedMilestoneIds.includes(milestoneId);
      const nextIds = exists
        ? prev.schedule.completedMilestoneIds.filter((id) => id !== milestoneId)
        : [...prev.schedule.completedMilestoneIds, milestoneId];

      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          completedMilestoneIds: nextIds,
        },
      };
    });
  }, []);

  const recordQuizAnswer = useCallback(
    (questionId: string, selectedIndex: number, isCorrect: boolean) => {
      setState((prev) => {
        const nextWrongSet = new Set(prev.quiz.wrongQuestionIds);
        if (isCorrect) {
          nextWrongSet.delete(questionId);
        } else {
          nextWrongSet.add(questionId);
        }

        return {
          ...prev,
          quiz: {
            attemptsByQuestion: {
              ...prev.quiz.attemptsByQuestion,
              [questionId]: {
                questionId,
                selectedIndex,
                isCorrect,
                answeredAt: new Date().toISOString(),
              },
            },
            wrongQuestionIds: Array.from(nextWrongSet),
            totalAnsweredCount: prev.quiz.totalAnsweredCount + 1,
            totalCorrectCount: prev.quiz.totalCorrectCount + (isCorrect ? 1 : 0),
          },
        };
      });
    },
    []
  );

  const resetQuizProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      quiz: {
        attemptsByQuestion: {},
        wrongQuestionIds: [],
        totalAnsweredCount: 0,
        totalCorrectCount: 0,
      },
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    const fresh = createDefaultState();
    setState(fresh);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  }, [storageKey]);

  const toggleTopicCompleted = useCallback((topicId: string) => {
    setState((prev) => {
      const current = prev.completedTopicIds ?? [];
      const exists = current.includes(topicId);
      const nextIds = exists
        ? current.filter((id) => id !== topicId)
        : [...current, topicId];
      return {
        ...prev,
        completedTopicIds: nextIds,
      };
    });
  }, []);

  const updateStudyPace = useCallback(
    (patch: Partial<StudyPaceSettings>) => {
      setState((prev) => {
        const current = prev.pace ?? DEFAULT_PACE;
        return {
          ...prev,
          pace: {
            preset: patch.preset ?? current.preset,
            customDays:
              patch.customDays !== undefined
                ? Math.max(1, Math.min(365, Math.round(patch.customDays)))
                : current.customDays,
            dailyTopics:
              patch.dailyTopics !== undefined
                ? Math.max(1, Math.min(12, Math.round(patch.dailyTopics)))
                : current.dailyTopics,
            dailyQuestions:
              patch.dailyQuestions !== undefined
                ? Math.max(1, Math.min(50, Math.round(patch.dailyQuestions)))
                : current.dailyQuestions,
          },
        };
      });
    },
    []
  );

  return {
    state,
    saveDiagnostic,
    updateScheduleDates,
    toggleMilestone,
    recordQuizAnswer,
    resetQuizProgress,
    toggleTopicCompleted,
    updateStudyPace,
    resetAllProgress,
  };
}
