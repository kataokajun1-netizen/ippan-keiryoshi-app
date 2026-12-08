export type SubjectId = string;

export type StudyLevelId =
  | 'beginner'
  | 'science_base'
  | 'retaker'
  | 'exempt_holder';

export type WeakAreaId = string;

export type WeeklyHoursId = 'under_5' | '5_to_10' | 'over_10';

export interface ExamSubject {
  id: SubjectId;
  shortName: string;
  fullName: string;
  categoryGroup: string;
  questionCount: number;
  passingLine: string;
  difficulty: '基礎' | '標準' | 'やや難' | '難';
  recommendedHours: string;
  summary: string;
  keyTopics: string[];
  studyTip: string;
  exemptible?: boolean;
}

export interface ExemptionRule {
  id: string;
  targetPerson: string;
  exemptSubjects: string;
  note: string;
}

export interface StudyOrderStep {
  step: number;
  subjectShortName: string;
  title: string;
  reason: string;
  durationHint: string;
}

export interface DiagnosticOption<T extends string> {
  id: T;
  label: string;
  description: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  publisherOrType: string;
  tier: '基礎固め（初級〜中級）' | '標準・要点整理（中級）' | '実践・過去問（中級〜上級）';
  targetSubjects: SubjectId[];
  targetLevels: StudyLevelId[];
  addressesWeakAreas: WeakAreaId[];
  description: string;
  howToUse: string;
}

export interface ScheduleTemplatePhase {
  id: string;
  phaseLabel: string;
  title: string;
  /** Default relative timing before exam month (0 = exam month, 4 = 4 months before e.g. Aug for Dec exam) */
  monthsBeforeExamStart: number;
  monthsBeforeExamEnd: number;
  /** Optional pinned calendar month (e.g. 8 for August application) */
  fixedCalendarMonth?: number;
  isApplicationMilestone?: boolean;
  isExamMilestone?: boolean;
  description: string;
  tasks: string[];
  focusSubjects: string[];
}

export interface QuizQuestion {
  id: string;
  subjectId: SubjectId;
  unit: string;
  patternLabel: string;
  difficulty: '基本' | '標準' | '応用';
  question: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  keyPoint: string;
  similarQuestionId: string;
}

export interface QualificationConfig {
  id: string;
  name: string;
  shortName: string;
  authority: string;
  tagline: string;
  storageKeyPrefix: string;
  examScheduleRule: {
    applicationMonth: number; // e.g. 8 (August)
    applicationPeriodLabel: string;
    examMonth: number; // e.g. 12 (December)
    examNthSunday: number; // e.g. 2 (2nd Sunday)
    examDateLabel: string;
    passRateLabel: string;
    eligibilityLabel: string;
    totalFormatLabel: string;
    passingRuleSummary: string;
  };
  overview: {
    whatIsIt: string;
    careerFields: string[];
    merits: string[];
  };
  subjects: ExamSubject[];
  exemptionRules: ExemptionRule[];
  recommendedOrder: StudyOrderStep[];
  diagnostic: {
    levels: DiagnosticOption<StudyLevelId>[];
    weakAreas: DiagnosticOption<WeakAreaId>[];
    weeklyHours: DiagnosticOption<WeeklyHoursId>[];
  };
  materials: StudyMaterial[];
  schedulePhases: ScheduleTemplatePhase[];
  questions: QuizQuestion[];
}

export interface DiagnosticState {
  level: StudyLevelId;
  weakAreas: WeakAreaId[];
  weeklyHours: WeeklyHoursId;
  completedAt: string | null;
}

export interface ScheduleSettings {
  targetYear: number;
  startYear: number;
  startMonth: number; // 1-12
  completedMilestoneIds: string[];
}

export interface QuizAttemptRecord {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
  answeredAt: string;
}

export type PacePresetId =
  | '1w'
  | '2w'
  | '1m'
  | '2m'
  | '3m'
  | 'exam'
  | 'custom';

export interface StudyPaceSettings {
  preset: PacePresetId;
  customDays: number;
  dailyTopics: number;
  dailyQuestions: number;
}

export interface UserProgressState {
  diagnostic: DiagnosticState;
  schedule: ScheduleSettings;
  quiz: {
    attemptsByQuestion: Record<string, QuizAttemptRecord>;
    wrongQuestionIds: string[];
    totalAnsweredCount: number;
    totalCorrectCount: number;
  };
  completedTopicIds?: string[];
  pace?: StudyPaceSettings;
}
