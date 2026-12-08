import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  ClipboardCheck,
  PenSquare,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type {
  QualificationConfig,
  SubjectId,
  UserProgressState,
} from '../data/types';
import {
  buildPersonalizedRecommendation,
  formatJapaneseDate,
  generateReverseSchedule,
  getDaysBetween,
} from '../utils/studyPlanner';
import { DailyTopicSection } from './DailyTopicSection';

export type AppTab = 'home' | 'quiz' | 'guide' | 'plan';

interface HomeViewProps {
  config: QualificationConfig;
  progress: UserProgressState;
  onNavigate: (tab: AppTab) => void;
  onStartQuizSubject: (
    subjectId: SubjectId | 'all',
    reviewMode?: boolean
  ) => void;
  onOpenPlanSection: (section: 'schedule' | 'diagnostic') => void;
  onToggleTopicCompleted?: (topicId: string) => void;
  onResetAll: () => void;
}

const SUBJECT_ACCENT_DOT: Record<string, string> = {
  ikki: 'bg-[#10243E]',
  keishitsu: 'bg-[#1D5AA6]',
  houki: 'bg-[#0F766E]',
  kanri: 'bg-[#475569]',
};

function ProgressRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped / 100);

  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      className="hidden sm:block shrink-0 -rotate-90"
      aria-hidden="true"
    >
      <circle
        cx="22"
        cy="22"
        r={radius}
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="4"
      />
      <circle
        cx="22"
        cy="22"
        r={radius}
        fill="none"
        stroke="#1D5AA6"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        className="transition-[stroke-dashoffset] duration-300"
      />
    </svg>
  );
}

export function HomeView({
  config,
  progress,
  onNavigate,
  onStartQuizSubject,
  onOpenPlanSection,
  onToggleTopicCompleted,
  onResetAll,
}: HomeViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const today = new Date();
  const scheduleInfo = generateReverseSchedule(
    config,
    progress.schedule.targetYear,
    progress.schedule.startYear,
    progress.schedule.startMonth
  );

  const daysToExam = getDaysBetween(today, scheduleInfo.examDate);
  const daysToApplication = getDaysBetween(
    today,
    scheduleInfo.applicationDeadline
  );

  const totalQuestions = config.questions.length;
  const answeredUnique = Object.keys(progress.quiz.attemptsByQuestion).length;
  const wrongCount = progress.quiz.wrongQuestionIds.length;

  const accuracyPercent =
    progress.quiz.totalAnsweredCount > 0
      ? Math.round(
          (progress.quiz.totalCorrectCount / progress.quiz.totalAnsweredCount) *
            100
        )
      : 0;

  const answeredPercent =
    totalQuestions > 0
      ? Math.round((answeredUnique / totalQuestions) * 100)
      : 0;

  const totalMilestones = scheduleInfo.milestones.length;
  const completedMilestones = scheduleInfo.milestones.filter((m) =>
    progress.schedule.completedMilestoneIds.includes(m.id)
  ).length;
  const schedulePercent =
    totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0;

  const nextMilestone = scheduleInfo.milestones.find(
    (m) => !progress.schedule.completedMilestoneIds.includes(m.id)
  );

  const recommendation = buildPersonalizedRecommendation(
    config,
    progress.diagnostic
  );

  const hasDiagnosed = Boolean(progress.diagnostic.completedAt);
  const currentLevelLabel =
    config.diagnostic.levels.find((l) => l.id === progress.diagnostic.level)
      ?.label ?? '';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* First View: Exam Countdown & 1-Tap Study Launch */}
      <section className="rounded-2xl bg-[#10243E] text-white p-5 sm:p-7 shadow-sm space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
          <h1 className="font-medium tracking-wide truncate">
            {progress.schedule.targetYear}年度 {config.name}試験対策
          </h1>
          <button
            type="button"
            onClick={() => onOpenPlanSection('schedule')}
            className="text-slate-200 hover:text-white underline underline-offset-4 decoration-white/35 whitespace-nowrap shrink-0 cursor-pointer py-0.5"
          >
            目標日を変更
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-xs sm:text-sm text-slate-300">
                本試験まで
              </span>
              <span className="font-mono tabular-nums text-4xl sm:text-5xl font-bold tracking-tight text-white leading-none">
                {daysToExam > 0 ? daysToExam : 0}
              </span>
              <span className="text-sm sm:text-base text-slate-200 font-medium">
                {daysToExam > 0 ? '日' : '日（経過）'}
              </span>
            </div>
            <p className="text-[11.5px] sm:text-xs text-slate-300 tabular-nums leading-relaxed">
              {formatJapaneseDate(scheduleInfo.examDate)}目安
              <span aria-hidden="true" className="mx-1.5 text-white/30">
                ·
              </span>
              8月申込{' '}
              {daysToApplication > 0
                ? `あと${daysToApplication}日`
                : '時期を確認'}
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onStartQuizSubject('all', false)}
              className="w-full sm:w-auto min-h-[50px] px-5 py-3 rounded-xl bg-white text-[#10243E] font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-100 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer shadow-xs"
            >
              <PenSquare className="w-4 h-4 text-[#1D5AA6] shrink-0" />
              <span>
                {answeredUnique === 0
                  ? '学習をはじめる'
                  : '問題演習をつづける'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            {wrongCount > 0 && (
              <button
                type="button"
                onClick={() => onStartQuizSubject('all', true)}
                className="w-full sm:w-auto min-h-[48px] px-4 py-2.5 rounded-xl bg-rose-600 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-rose-500 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">
                  弱点を復習する（残り{wrongCount}問）
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Compact 3-Column KPI Strip (fits above the fold on mobile) */}
      <section
        aria-label="学習進捗サマリー"
        className="grid grid-cols-3 gap-2.5 sm:gap-4"
      >
        <div className="rounded-xl sm:rounded-2xl bg-white border border-slate-200 p-3 sm:p-5 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              累計正答率
            </p>
            <p className="mt-1 font-mono tabular-nums text-lg sm:text-2xl font-bold text-[#10243E] leading-tight">
              {progress.quiz.totalAnsweredCount > 0
                ? `${accuracyPercent}%`
                : '—'}
            </p>
            <p className="mt-0.5 text-[10.5px] sm:text-xs text-slate-500 tabular-nums truncate">
              {progress.quiz.totalAnsweredCount > 0
                ? `${progress.quiz.totalCorrectCount}/${progress.quiz.totalAnsweredCount}正解`
                : '未解答'}
            </p>
            <div className="sm:hidden mt-2 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D5AA6] rounded-full transition-[width] duration-300"
                style={{ width: `${accuracyPercent}%` }}
              />
            </div>
          </div>
          <ProgressRing percent={accuracyPercent} />
        </div>

        <div className="rounded-xl sm:rounded-2xl bg-white border border-slate-200 p-3 sm:p-5 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              解答済み
            </p>
            <p className="mt-1 font-mono tabular-nums text-lg sm:text-2xl font-bold text-[#10243E] leading-tight">
              {answeredUnique}
              <span className="text-[11px] sm:text-sm font-normal text-slate-500 ml-0.5">
                /{totalQuestions}
              </span>
            </p>
            <p
              className={`mt-0.5 text-[10.5px] sm:text-xs tabular-nums truncate ${
                wrongCount > 0
                  ? 'text-rose-700 font-semibold'
                  : 'text-slate-500'
              }`}
            >
              {wrongCount > 0 ? `要復習 ${wrongCount}問` : `到達 ${answeredPercent}%`}
            </p>
            <div className="sm:hidden mt-2 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D5AA6] rounded-full transition-[width] duration-300"
                style={{ width: `${answeredPercent}%` }}
              />
            </div>
          </div>
          <ProgressRing percent={answeredPercent} />
        </div>

        <div className="rounded-xl sm:rounded-2xl bg-white border border-slate-200 p-3 sm:p-5 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              計画達成
            </p>
            <p className="mt-1 font-mono tabular-nums text-lg sm:text-2xl font-bold text-[#10243E] leading-tight">
              {schedulePercent}%
            </p>
            <p className="mt-0.5 text-[10.5px] sm:text-xs text-slate-500 tabular-nums truncate">
              {completedMilestones}/{totalMilestones}完了
            </p>
            <div className="sm:hidden mt-2 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D5AA6] rounded-full transition-[width] duration-300"
                style={{ width: `${schedulePercent}%` }}
              />
            </div>
          </div>
          <ProgressRing percent={schedulePercent} />
        </div>
      </section>

      {/* Main 2-column content on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* 4-Subject Progress Cards */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#10243E]">
                4科目の進捗・演習
              </h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                タップして各科目の演習を開始
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="text-xs font-semibold text-[#1D5AA6] hover:underline whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              試験ガイド →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {config.subjects.map((subject) => {
              const subjectQuestions = config.questions.filter(
                (q) => q.subjectId === subject.id
              );
              const sTotal = subjectQuestions.length;
              const sAnswered = subjectQuestions.filter(
                (q) => Boolean(progress.quiz.attemptsByQuestion[q.id])
              ).length;
              const sCorrect = subjectQuestions.filter(
                (q) => progress.quiz.attemptsByQuestion[q.id]?.isCorrect
              ).length;
              const sWrong = subjectQuestions.filter((q) =>
                progress.quiz.wrongQuestionIds.includes(q.id)
              ).length;
              const isExempt =
                progress.diagnostic.level === 'exempt_holder' &&
                Boolean(subject.exemptible);

              const sAnsweredPct =
                sTotal > 0 ? Math.round((sAnswered / sTotal) * 100) : 0;
              const sCorrectPct =
                sTotal > 0 ? Math.round((sCorrect / sTotal) * 100) : 0;
              const sAccuracy =
                sAnswered > 0 ? Math.round((sCorrect / sAnswered) * 100) : null;

              const groupTag = subject.exemptible ? '共通' : '専門';

              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => onStartQuizSubject(subject.id, false)}
                  className={`w-full rounded-xl border p-3.5 sm:p-4 text-left transition-all cursor-pointer group active:scale-[0.99] flex flex-col justify-between gap-2.5 ${
                    sWrong > 0
                      ? 'bg-white border-rose-200/90 hover:border-rose-300 hover:bg-rose-50/25'
                      : 'bg-slate-50/50 border-slate-200/90 hover:border-[#1D5AA6] hover:bg-[#EFF5FC]/40'
                  } ${isExempt ? 'opacity-75' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            SUBJECT_ACCENT_DOT[subject.id] ?? 'bg-slate-400'
                          }`}
                        />
                        <span className="text-sm font-bold text-[#10243E]">
                          {subject.shortName}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                          {groupTag}
                        </span>
                        {isExempt && (
                          <span className="text-[11px] font-semibold text-[#1D5AA6]">
                            · 免除
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-snug line-clamp-1">
                        {subject.fullName}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D5AA6] group-hover:translate-x-0.5 shrink-0 mt-0.5 transition-all" />
                  </div>

                  {/* Dual-layer progress bar: light blue = answered, solid blue = correct */}
                  <div className="space-y-1.5">
                    <div className="relative w-full h-2 bg-slate-200/75 rounded-full overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-[#1D5AA6]/25 rounded-full transition-[width] duration-300"
                        style={{ width: `${sAnsweredPct}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 bg-[#1D5AA6] rounded-full transition-[width] duration-300"
                        style={{ width: `${sCorrectPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11.5px] tabular-nums">
                      <span className="text-slate-600">
                        解答{' '}
                        <strong className="font-mono font-semibold text-[#10243E]">
                          {sAnswered}/{sTotal}
                        </strong>
                        問
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {sWrong > 0 && (
                          <span className="font-semibold text-rose-700">
                            要復習 {sWrong}
                          </span>
                        )}
                        <span
                          className={`font-mono font-semibold ${
                            sAccuracy === null
                              ? 'text-slate-400'
                              : sAccuracy >= 60
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                          }`}
                        >
                          正答率 {sAccuracy !== null ? `${sAccuracy}%` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right column: Compact Diagnostic + Next Milestone */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 sm:gap-4">
          <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#10243E]">
                  <ClipboardCheck className="w-4 h-4 text-[#1D5AA6] shrink-0" />
                  <h2 className="text-sm sm:text-base font-bold">
                    実力診断・おすすめ参考書
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-slate-500 shrink-0">
                  {hasDiagnosed ? '診断済み' : '未実施'}
                </span>
              </div>

              {hasDiagnosed ? (
                <p className="text-xs sm:text-sm text-slate-700 leading-snug">
                  <span className="text-slate-500">{currentLevelLabel} · </span>
                  <span className="font-medium text-[#10243E]">
                    {recommendation.headline}
                  </span>
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  レベルと苦手分野から、科目配分と参考書を自動で提案します。
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenPlanSection('diagnostic')}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EFF5FC] text-[#1D5AA6] font-semibold text-xs sm:text-sm hover:bg-[#E1ECFA] transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>
                {hasDiagnosed ? '戦略・参考書を見る' : '1分で実力診断をする'}
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#10243E]">
                  <Calendar className="w-4 h-4 text-[#1D5AA6] shrink-0" />
                  <h2 className="text-sm sm:text-base font-bold">
                    次のマイルストーン
                  </h2>
                </div>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                  {completedMilestones}/{totalMilestones}
                </span>
              </div>

              {nextMilestone ? (
                <div className="space-y-0.5">
                  <p className="text-[11.5px] font-semibold text-[#1D5AA6] tabular-nums">
                    {nextMilestone.periodLabel}
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-[#10243E] leading-snug">
                    {nextMilestone.title}
                  </p>
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-emerald-800 font-medium">
                  全ステップ完了。直前復習で仕上げましょう。
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenPlanSection('schedule')}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 text-[#10243E] font-semibold text-xs sm:text-sm hover:bg-slate-50 transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>逆算スケジュールを開く</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </section>
        </div>
      </div>

      {/* Daily 1-Theme Foundation Input Card */}
      <DailyTopicSection
        completedTopicIds={progress.completedTopicIds ?? []}
        dailyTopics={progress.pace?.dailyTopics ?? 1}
        onToggleTopicCompleted={(topicId) => onToggleTopicCompleted?.(topicId)}
        onPracticeSubject={(subjectId) => onStartQuizSubject(subjectId, false)}
        onOpenPaceSettings={() => onOpenPlanSection('schedule')}
      />

      {/* Compact Footer & Inline Reset */}
      <footer className="pt-3 pb-2 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-[11.5px] text-slate-500">
        <p>進捗データはこのブラウザに自動保存されます。</p>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <span className="text-rose-700 font-medium">初期化しますか？</span>
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setConfirmReset(false);
              }}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-rose-700 text-white font-medium hover:bg-rose-800 transition-colors cursor-pointer"
            >
              初期化する
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              戻る
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>データをリセット</span>
          </button>
        )}
      </footer>
    </div>
  );
}
