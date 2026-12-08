import type {
  DiagnosticState,
  PacePresetId,
  QualificationConfig,
  StudyMaterial,
  StudyPaceSettings,
  SubjectId,
  UserProgressState,
} from '../data/types';

/**
 * 指定年月の第N日曜日の Date を算出する（ローカル時間）
 */
export function getNthSundayOfMonth(
  year: number,
  month1to12: number,
  nth: number
): Date {
  const firstDay = new Date(year, month1to12 - 1, 1);
  const firstDayOfWeek = firstDay.getDay(); // 0 = Sun
  const offsetToFirstSunday = (7 - firstDayOfWeek) % 7;
  const dateOfNthSunday = 1 + offsetToFirstSunday + (nth - 1) * 7;
  return new Date(year, month1to12 - 1, dateOfNthSunday);
}

/**
 * 2つの日付の残り日数（切り上げ）を返す
 */
export function getDaysBetween(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  const diffMs = end.getTime() - start.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatJapaneseDate(date: Date): string {
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekdays[date.getDay()]}）`;
}

export interface GeneratedMilestone {
  id: string;
  phaseLabel: string;
  periodLabel: string;
  title: string;
  description: string;
  tasks: string[];
  focusSubjects: string[];
  isApplicationMilestone?: boolean;
  isExamMilestone?: boolean;
  isCompressed?: boolean;
}

function addMonths(year: number, month1to12: number, delta: number): { year: number; month: number } {
  const total = year * 12 + (month1to12 - 1) + delta;
  return {
    year: Math.floor(total / 12),
    month: (total % 12) + 1,
  };
}

function formatYM(ym: { year: number; month: number }, baseYear: number): string {
  return ym.year === baseYear ? `${ym.month}月` : `${ym.year}年${ym.month}月`;
}

/**
 * 目標受験年と学習開始年月から、8月申込・12月本番基準の逆算マイルストーンを生成する
 */
export function generateReverseSchedule(
  config: QualificationConfig,
  targetYear: number,
  startYear: number,
  startMonth: number
): {
  examDate: Date;
  applicationDeadline: Date;
  totalMonths: number;
  paceLabel: string;
  milestones: GeneratedMilestone[];
} {
  const examMonth = config.examScheduleRule.examMonth;
  const appMonth = config.examScheduleRule.applicationMonth;
  const examDate = getNthSundayOfMonth(
    targetYear,
    examMonth,
    config.examScheduleRule.examNthSunday
  );
  // 申込締切目安: 8月15日
  const applicationDeadline = new Date(targetYear, appMonth - 1, 15);

  const startTotal = startYear * 12 + (startMonth - 1);
  const examTotal = targetYear * 12 + (examMonth - 1);
  const totalMonths = Math.max(1, examTotal - startTotal + 1);

  let paceLabel = '標準ペース（着実に全範囲を仕上げ可能）';
  if (totalMonths >= 10) {
    paceLabel = 'ゆとり計画（基礎の学び直しから無理なく対応）';
  } else if (totalMonths <= 5) {
    paceLabel = '短期集中ペース（過去問と頻出単元への絞り込み推奨）';
  }

  const milestones: GeneratedMilestone[] = config.schedulePhases.map((phase) => {
    if (phase.isExamMilestone) {
      return {
        id: phase.id,
        phaseLabel: phase.phaseLabel,
        periodLabel: `${targetYear}年${examMonth}月（${examDate.getDate()}日 本番目安）`,
        title: phase.title,
        description: phase.description,
        tasks: phase.tasks,
        focusSubjects: phase.focusSubjects,
        isExamMilestone: true,
      };
    }

    if (phase.isApplicationMilestone) {
      const appTotal = targetYear * 12 + (appMonth - 1);
      const isPastStart = appTotal < startTotal;
      return {
        id: phase.id,
        phaseLabel: phase.phaseLabel,
        periodLabel: isPastStart
          ? `${targetYear}年${appMonth}月（申込期間 要確認）`
          : `${targetYear}年7月下旬〜${appMonth}月中旬`,
        title: phase.title,
        description: isPastStart
          ? '開始時点が標準の8月申込を過ぎています。すでに申込済みか確認し、直ちに過去問演習へ移行しましょう。'
          : phase.description,
        tasks: phase.tasks,
        focusSubjects: phase.focusSubjects,
        isApplicationMilestone: true,
        isCompressed: isPastStart,
      };
    }

    // 通常の逆算フェーズ
    const idealStartTotal = examTotal - phase.monthsBeforeExamStart;
    const idealEndTotal = examTotal - phase.monthsBeforeExamEnd;

    const clampedStartTotal = Math.max(startTotal, Math.min(examTotal, idealStartTotal));
    const clampedEndTotal = Math.max(clampedStartTotal, Math.min(examTotal, idealEndTotal));
    const isCompressed = idealEndTotal < startTotal;

    const startYM = addMonths(0, 1, clampedStartTotal);
    const endYM = addMonths(0, 1, clampedEndTotal);

    const periodLabel = isCompressed
      ? `${formatYM({ year: startYear, month: startMonth }, targetYear)}（短期圧縮）`
      : startYM.year === endYM.year && startYM.month === endYM.month
        ? `${formatYM(startYM, targetYear)}`
        : `${formatYM(startYM, targetYear)}〜${formatYM(endYM, targetYear)}`;

    return {
      id: phase.id,
      phaseLabel: phase.phaseLabel,
      periodLabel,
      title: phase.title,
      description: isCompressed
        ? `残り期間が短いため、このステップは要点確認のみに短縮し、過去問と並行して進めます。${phase.description}`
        : phase.description,
      tasks: phase.tasks,
      focusSubjects: phase.focusSubjects,
      isCompressed,
    };
  });

  return {
    examDate,
    applicationDeadline,
    totalMonths,
    paceLabel,
    milestones,
  };
}

export interface PersonalizedRecommendation {
  headline: string;
  strategySummary: string;
  weeklyPlanHint: string;
  subjectPriority: {
    rank: number;
    shortName: string;
    fullName: string;
    note: string;
    isExempt?: boolean;
  }[];
  recommendedMaterials: {
    material: StudyMaterial;
    matchReason: string;
    priorityLabel: '最優先' | 'おすすめ' | '補助教材';
  }[];
}

/**
 * 実力診断の選択結果から、学習優先順位と推奨教材を自動生成する
 */
export function buildPersonalizedRecommendation(
  config: QualificationConfig,
  diagnostic: DiagnosticState
): PersonalizedRecommendation {
  const { level, weakAreas, weeklyHours } = diagnostic;
  const hasMathOrPhysicsWeak =
    weakAreas.includes('math') || weakAreas.includes('physics');
  const hasStatWeak = weakAreas.includes('statistics');
  const hasLawWeak = weakAreas.includes('law');

  let headline = '基礎固めと得点源づくりを両立するバランス戦略';
  let strategySummary =
    '共通科目（法規・管理）で確実に7割前後を確保しつつ、専門科目（計質・一基）を合算6割以上に引き上げる王道ルートが最適です。';

  if (level === 'exempt_holder') {
    headline = '専門2科目（一基・計質）一点集中ルート';
    strategySummary =
      '共通科目（法規・管理）が免除対象のため、学習時間のすべてを「計質」と「一基」に投下できます。知識問題も多い計質で7割を狙い、一基の計算負担を抑える配分がおすすめです。';
  } else if (level === 'beginner') {
    headline = hasMathOrPhysicsWeak
      ? '初級〜中級テキストで土台を作る「挫折しない基礎固め」ルート'
      : '管理・法規で早めに自信をつける「段階ステップアップ」ルート';
    strategySummary = hasMathOrPhysicsWeak
      ? 'いきなり本試験の一基過去問に入ると数式でつまずきやすいため、最初の1〜2ヶ月は高校物理・数学の基礎ドリルを並行しましょう。同時に管理・法規から進めて得点源を固めます。'
      : 'まずはSI単位や統計の考え方（管理）と暗記で伸びる法規を固め、中盤から計質・一基の計算問題へスムーズに移行します。';
  } else if (level === 'science_base') {
    headline = '中級〜上級の実践問題集を中心に回す「効率突破」ルート';
    strategySummary =
      '物理・数学の土台があるため、テキスト通読は最小限にして早めに過去問演習へ入りましょう。計量法特有のルール（法規）と空気浮力・はかり仕様（計質）の暗記漏れ対策が鍵になります。';
  } else if (level === 'retaker') {
    headline = '過去問分析×弱点ピンポイント克服の「短期合格」ルート';
    strategySummary =
      '前回の失点原因になりやすい苦手単元に時間を集中させます。本番形式の演習と類題トレーニングで「解ける問題を確実に落とさない」精度を仕上げましょう。';
  }

  const weeklyPlanHint =
    weeklyHours === 'under_5'
      ? '週3〜5時間ペース：平日は通勤・昼休みにスマホで法規・管理を5問ずつ、休日にまとめて計算問題（一基・計質）を解く配分が継続しやすいです。'
      : weeklyHours === '5_to_10'
        ? '週6〜10時間ペース：平日1時間（インプット＋4択演習）、休日2〜3時間（過去問・計算演習）が合格者の標準リズムです。'
        : '週11時間以上ペース：1日2時間近く確保できるため、過去問3〜5年分の3周と苦手単元の集中演習まで十分に回せます。';

  // 科目優先順位の決定
  const subjectMap = new Map(config.subjects.map((s) => [s.id, s]));
  let orderedIds: string[];

  if (level === 'exempt_holder') {
    orderedIds = hasMathOrPhysicsWeak
      ? ['keishitsu', 'ikki', 'kanri', 'houki']
      : ['ikki', 'keishitsu', 'kanri', 'houki'];
  } else if (level === 'science_base') {
    orderedIds = hasLawWeak
      ? ['houki', 'keishitsu', 'ikki', 'kanri']
      : ['keishitsu', 'ikki', 'houki', 'kanri'];
  } else if (level === 'retaker') {
    orderedIds = hasMathOrPhysicsWeak
      ? ['ikki', 'keishitsu', 'kanri', 'houki']
      : hasStatWeak
        ? ['kanri', 'keishitsu', 'ikki', 'houki']
        : ['keishitsu', 'ikki', 'houki', 'kanri'];
  } else {
    // beginner
    orderedIds = ['kanri', 'houki', 'keishitsu', 'ikki'];
  }

  const subjectPriority = orderedIds
    .map((id, idx) => {
      const subj = subjectMap.get(id);
      if (!subj) return null;
      const isExempt = level === 'exempt_holder' && Boolean(subj.exemptible);
      let note = subj.studyTip;
      if (isExempt) {
        note = '環境計量士合格により免除対象（出願時の免除申請を忘れずに）。';
      } else if (id === 'ikki' && hasMathOrPhysicsWeak) {
        note = '苦手意識があるため、早い段階から基礎計算を毎日少しずつ並行するのがおすすめです。';
      } else if (id === 'kanri' && hasStatWeak) {
        note = '統計・不確かさは入門教材で図解イメージをつかんでから過去問に入るとスムーズです。';
      } else if (id === 'houki' && hasLawWeak) {
        note = '周期・有効期間などの数値をスキマ時間の4択演習で反復し、得点源に変えましょう。';
      }
      return {
        rank: idx + 1,
        shortName: subj.shortName,
        fullName: subj.fullName,
        note,
        isExempt,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  // 教材のスコアリングと提案理由生成
  const scoredMaterials = config.materials
    .filter((mat) => {
      if (level === 'exempt_holder') {
        // 免除対象科目のみの教材は除外
        return mat.targetSubjects.some((sid) => sid === 'ikki' || sid === 'keishitsu');
      }
      return true;
    })
    .map((mat) => {
      let score = 0;
      const reasons: string[] = [];

      if (mat.targetLevels.includes(level)) {
        score += 3;
      }

      const matchedWeak = mat.addressesWeakAreas.filter((w) =>
        weakAreas.includes(w)
      );
      if (matchedWeak.length > 0) {
        score += matchedWeak.length * 2;
        const weakLabels = matchedWeak
          .map((id) => config.diagnostic.weakAreas.find((w) => w.id === id)?.label.split('（')[0])
          .filter(Boolean)
          .join('・');
        reasons.push(`苦手に挙げた「${weakLabels}」の対策に直結`);
      }

      if (mat.id === 'mat-past-exam-official') {
        score += level === 'retaker' || level === 'science_base' ? 5 : 3;
        reasons.push('全受験者に必須の本試験レベル対策');
      }

      if (level === 'beginner' && mat.tier.startsWith('基礎固め')) {
        score += 3;
        reasons.push('初学者のつまずきを防ぐやさしい解説レベル');
      }

      if (
        (level === 'science_base' || level === 'retaker' || level === 'exempt_holder') &&
        mat.tier.startsWith('実践')
      ) {
        score += 2;
        reasons.push('基礎を活かして実戦力を最短で伸ばせる構成');
      }

      if (reasons.length === 0) {
        reasons.push('対象科目の頻出論点をバランスよく整理');
      }

      const priorityLabel: '最優先' | 'おすすめ' | '補助教材' =
        score >= 6 ? '最優先' : score >= 4 ? 'おすすめ' : '補助教材';

      return {
        material: mat,
        score,
        matchReason: reasons.join(' / '),
        priorityLabel,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ material, matchReason, priorityLabel }) => ({
      material,
      matchReason,
      priorityLabel,
    }));

  return {
    headline,
    strategySummary,
    weeklyPlanHint,
    subjectPriority,
    recommendedMaterials: scoredMaterials,
  };
}

export interface SubjectAllocationItem {
  id: SubjectId;
  shortName: string;
  fullName: string;
  groupLabel: '専門科目' | '共通科目';
  isExempt: boolean;
  sharePercent: number;
  weeklyHoursEstimate: number;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  accuracyPercent: number | null;
  focusTag: string | null;
}

const BASE_SUBJECT_WEIGHTS: Record<string, number> = {
  ikki: 100, // 目安 80〜120h
  keishitsu: 75, // 目安 60〜90h
  houki: 50, // 目安 40〜60h
  kanri: 60, // 目安 50〜70h
};

const WEEKLY_HOURS_MIDPOINT: Record<DiagnosticState['weeklyHours'], number> = {
  under_5: 4,
  '5_to_10': 8,
  over_10: 13,
};

/**
 * 診断結果（レベル・苦手分野・週間学習時間）と実際の問題演習履歴（誤答数）から、
 * 4科目の推奨学習時間配分（%）と弱点連動ステータスを算出する。
 */
export function buildSubjectAllocation(
  config: QualificationConfig,
  progress: UserProgressState,
  diagnostic: DiagnosticState
): {
  totalWeeklyHours: number;
  items: SubjectAllocationItem[];
} {
  const totalWeeklyHours = WEEKLY_HOURS_MIDPOINT[diagnostic.weeklyHours] ?? 8;
  const isExemptHolder = diagnostic.level === 'exempt_holder';

  const rawItems = config.subjects.map((subj) => {
    const isExempt = isExemptHolder && Boolean(subj.exemptible);
    const subjQuestions = config.questions.filter(
      (q) => q.subjectId === subj.id
    );
    const totalQuestions = subjQuestions.length;

    let answeredCount = 0;
    let correctCount = 0;
    let wrongCount = 0;

    for (const q of subjQuestions) {
      const attempt = progress.quiz.attemptsByQuestion[q.id];
      if (attempt) {
        answeredCount += 1;
        if (attempt.isCorrect) correctCount += 1;
      }
      if (progress.quiz.wrongQuestionIds.includes(q.id)) {
        wrongCount += 1;
      }
    }

    const accuracyPercent =
      answeredCount > 0
        ? Math.round((correctCount / answeredCount) * 100)
        : null;

    let weight = isExempt ? 0 : (BASE_SUBJECT_WEIGHTS[subj.id] ?? 60);
    let focusTag: string | null = null;

    if (!isExempt) {
      if (
        subj.id === 'ikki' &&
        (diagnostic.weakAreas.includes('math') ||
          diagnostic.weakAreas.includes('physics'))
      ) {
        weight += 25;
        focusTag = '苦手強化';
      }
      if (
        subj.id === 'keishitsu' &&
        diagnostic.weakAreas.includes('instruments')
      ) {
        weight += 18;
        focusTag = '苦手強化';
      }
      if (subj.id === 'houki' && diagnostic.weakAreas.includes('law')) {
        weight += 15;
        focusTag = '苦手強化';
      }
      if (
        subj.id === 'kanri' &&
        diagnostic.weakAreas.includes('statistics')
      ) {
        weight += 18;
        focusTag = '苦手強化';
      }

      if (wrongCount > 0) {
        weight += Math.min(wrongCount * 6, 24);
        focusTag = `要復習 ${wrongCount}問`;
      }
    }

    const groupLabel: '専門科目' | '共通科目' = subj.exemptible
      ? '共通科目'
      : '専門科目';

    return {
      id: subj.id,
      shortName: subj.shortName,
      fullName: subj.fullName,
      groupLabel,
      isExempt,
      weight,
      totalQuestions,
      answeredCount,
      correctCount,
      wrongCount,
      accuracyPercent,
      focusTag,
    };
  });

  const activeTotalWeight = rawItems.reduce((sum, item) => sum + item.weight, 0);

  // 合計がちょうど 100% になるよう最大剰余法で丸める
  const activeIndices = rawItems
    .map((item, idx) => (item.weight > 0 ? idx : -1))
    .filter((idx) => idx >= 0);

  const exactShares = rawItems.map((item) =>
    activeTotalWeight > 0 ? (item.weight / activeTotalWeight) * 100 : 0
  );
  const roundedShares = exactShares.map((v) => Math.floor(v));
  let remainder =
    activeIndices.length > 0
      ? 100 - roundedShares.reduce((sum, v) => sum + v, 0)
      : 0;

  const byFraction = [...activeIndices].sort(
    (a, b) => exactShares[b] - roundedShares[b] - (exactShares[a] - roundedShares[a])
  );
  for (let i = 0; i < remainder && i < byFraction.length; i += 1) {
    roundedShares[byFraction[i]] += 1;
  }

  const items: SubjectAllocationItem[] = rawItems.map((item, idx) => {
    const sharePercent = roundedShares[idx];
    const weeklyHoursEstimate =
      Math.round(((totalWeeklyHours * sharePercent) / 100) * 10) / 10;
    return {
      id: item.id,
      shortName: item.shortName,
      fullName: item.fullName,
      groupLabel: item.groupLabel,
      isExempt: item.isExempt,
      sharePercent,
      weeklyHoursEstimate,
      totalQuestions: item.totalQuestions,
      answeredCount: item.answeredCount,
      correctCount: item.correctCount,
      wrongCount: item.wrongCount,
      accuracyPercent: item.accuracyPercent,
      focusTag: item.focusTag,
    };
  });

  return { totalWeeklyHours, items };
}

export const PACE_PRESETS: {
  id: PacePresetId;
  label: string;
  days?: number;
}[] = [
  { id: '1w', label: '1週間', days: 7 },
  { id: '2w', label: '2週間', days: 14 },
  { id: '1m', label: '1か月', days: 30 },
  { id: '2m', label: '2か月', days: 60 },
  { id: '3m', label: '3か月', days: 90 },
  { id: 'exam', label: '試験日まで' },
  { id: 'custom', label: '日数指定' },
];

export interface CyclePaceSummary {
  targetDays: number;
  totalTopics: number;
  completedTopics: number;
  remainingTopics: number;
  topicPercent: number;
  totalQuestions: number;
  answeredQuestions: number;
  remainingQuestions: number;
  questionPercent: number;
  recommendedDailyTopicsExact: number;
  recommendedDailyTopics: number;
  recommendedDailyQuestionsExact: number;
  recommendedDailyQuestions: number;
  estimatedTopicDays: number;
  estimatedQuestionDays: number;
  estimatedOverallDays: number;
  topicFinishLabel: string;
  questionFinishLabel: string;
  overallFinishLabel: string;
  isWithinTarget: boolean;
  overflowDays: number;
  possibleQuestionCycles: number;
}

function formatShortMonthDay(base: Date, addDaysCount: number): string {
  const target = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + addDaysCount
  );
  return `${target.getMonth() + 1}月${target.getDate()}日`;
}

export function resolveTargetDays(
  preset: PacePresetId,
  customDays: number,
  daysToExam: number
): number {
  const found = PACE_PRESETS.find((p) => p.id === preset);
  if (found?.days) return found.days;
  if (preset === 'exam') return Math.max(1, daysToExam > 0 ? daysToExam : 30);
  return Math.max(1, Math.min(365, Math.round(customDays || 21)));
}

/**
 * 基礎テーマ数・問題数・進捗・目標期間・1日あたり設定値から
 * 1周に必要な目安ペースと完了予測をリアルタイムに算出する。
 */
export function calculateCyclePace(params: {
  pace: StudyPaceSettings;
  totalTopics: number;
  completedTopics: number;
  totalQuestions: number;
  answeredQuestions: number;
  daysToExam: number;
  today?: Date;
}): CyclePaceSummary {
  const {
    pace,
    totalTopics,
    completedTopics,
    totalQuestions,
    answeredQuestions,
    daysToExam,
    today = new Date(),
  } = params;

  const targetDays = resolveTargetDays(pace.preset, pace.customDays, daysToExam);

  const safeCompletedTopics = Math.min(totalTopics, Math.max(0, completedTopics));
  const remainingTopics = Math.max(0, totalTopics - safeCompletedTopics);
  const topicPercent =
    totalTopics > 0 ? Math.round((safeCompletedTopics / totalTopics) * 100) : 0;

  const safeAnsweredQuestions = Math.min(
    totalQuestions,
    Math.max(0, answeredQuestions)
  );
  const remainingQuestions = Math.max(0, totalQuestions - safeAnsweredQuestions);
  const questionPercent =
    totalQuestions > 0
      ? Math.round((safeAnsweredQuestions / totalQuestions) * 100)
      : 0;

  const topicBasis = remainingTopics > 0 ? remainingTopics : totalTopics;
  const questionBasis =
    remainingQuestions > 0 ? remainingQuestions : totalQuestions;

  const recommendedDailyTopicsExact =
    Math.round((topicBasis / targetDays) * 10) / 10;
  const recommendedDailyTopics = Math.max(
    1,
    Math.min(12, Math.ceil(topicBasis / targetDays))
  );

  const recommendedDailyQuestionsExact =
    Math.round((questionBasis / targetDays) * 10) / 10;
  const recommendedDailyQuestions = Math.max(
    1,
    Math.min(50, Math.ceil(questionBasis / targetDays))
  );

  const safeDailyTopics = Math.max(1, pace.dailyTopics);
  const safeDailyQuestions = Math.max(1, pace.dailyQuestions);

  const estimatedTopicDays =
    remainingTopics === 0 ? 0 : Math.ceil(remainingTopics / safeDailyTopics);
  const estimatedQuestionDays =
    remainingQuestions === 0
      ? 0
      : Math.ceil(remainingQuestions / safeDailyQuestions);
  const estimatedOverallDays = Math.max(
    estimatedTopicDays,
    estimatedQuestionDays
  );

  const isWithinTarget = estimatedOverallDays <= targetDays;
  const overflowDays = Math.max(0, estimatedOverallDays - targetDays);

  const possibleQuestionCycles =
    totalQuestions > 0
      ? Math.round(((safeDailyQuestions * targetDays) / totalQuestions) * 10) / 10
      : 1;

  return {
    targetDays,
    totalTopics,
    completedTopics: safeCompletedTopics,
    remainingTopics,
    topicPercent,
    totalQuestions,
    answeredQuestions: safeAnsweredQuestions,
    remainingQuestions,
    questionPercent,
    recommendedDailyTopicsExact,
    recommendedDailyTopics,
    recommendedDailyQuestionsExact,
    recommendedDailyQuestions,
    estimatedTopicDays,
    estimatedQuestionDays,
    estimatedOverallDays,
    topicFinishLabel:
      estimatedTopicDays === 0
        ? '1周達成'
        : `${formatShortMonthDay(today, estimatedTopicDays)}頃`,
    questionFinishLabel:
      estimatedQuestionDays === 0
        ? '1周達成'
        : `${formatShortMonthDay(today, estimatedQuestionDays)}頃`,
    overallFinishLabel:
      estimatedOverallDays === 0
        ? '1周達成'
        : `${formatShortMonthDay(today, estimatedOverallDays)}頃`,
    isWithinTarget,
    overflowDays,
    possibleQuestionCycles,
  };
}
