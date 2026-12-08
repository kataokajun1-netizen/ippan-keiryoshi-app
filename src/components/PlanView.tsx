import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Calendar,
  Check,
  ClipboardCheck,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import {
  AMAZON_PR_DISCLOSURE,
  buildAmazonAffiliateUrl,
} from '../config/affiliate';
import { IPPAN_DAILY_TOPICS } from '../data/dailyTopics';
import type {
  DiagnosticState,
  QualificationConfig,
  StudyLevelId,
  StudyPaceSettings,
  SubjectId,
  UserProgressState,
  WeakAreaId,
  WeeklyHoursId,
} from '../data/types';
import {
  buildPersonalizedRecommendation,
  buildSubjectAllocation,
  formatJapaneseDate,
  generateReverseSchedule,
  getDaysBetween,
} from '../utils/studyPlanner';
import { CyclePaceCard } from './CyclePaceCard';

const FALLBACK_PACE: StudyPaceSettings = {
  preset: '2w',
  customDays: 21,
  dailyTopics: 1,
  dailyQuestions: 3,
};

interface PlanViewProps {
  config: QualificationConfig;
  progress: UserProgressState;
  initialSection: 'schedule' | 'diagnostic';
  onSaveDiagnostic: (next: Omit<DiagnosticState, 'completedAt'>) => void;
  onUpdateScheduleDates: (patch: {
    targetYear?: number;
    startYear?: number;
    startMonth?: number;
  }) => void;
  onToggleMilestone: (milestoneId: string) => void;
  onUpdateStudyPace?: (patch: Partial<StudyPaceSettings>) => void;
  onStartQuizSubject?: (subjectId: SubjectId | 'all', reviewMode?: boolean) => void;
}

const SUBJECT_BAR_COLORS: Record<string, string> = {
  ikki: 'bg-[#10243E]',
  keishitsu: 'bg-[#1D5AA6]',
  houki: 'bg-[#0F766E]',
  kanri: 'bg-[#475569]',
};

const SUBJECT_DOT_COLORS: Record<string, string> = {
  ikki: 'bg-[#10243E]',
  keishitsu: 'bg-[#1D5AA6]',
  houki: 'bg-[#0F766E]',
  kanri: 'bg-[#475569]',
};

export function PlanView({
  config,
  progress,
  initialSection,
  onSaveDiagnostic,
  onUpdateScheduleDates,
  onToggleMilestone,
  onUpdateStudyPace,
  onStartQuizSubject,
}: PlanViewProps) {
  const [activeSection, setActiveSection] = useState<'schedule' | 'diagnostic'>(
    initialSection
  );

  // 診断フォームのローカル入力状態（保存ボタンで永続化＆即時プレビュー）
  const [level, setLevel] = useState<StudyLevelId>(progress.diagnostic.level);
  const [weakAreas, setWeakAreas] = useState<WeakAreaId[]>(
    progress.diagnostic.weakAreas
  );
  const [weeklyHours, setWeeklyHours] = useState<WeeklyHoursId>(
    progress.diagnostic.weeklyHours
  );
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setLevel(progress.diagnostic.level);
    setWeakAreas(progress.diagnostic.weakAreas);
    setWeeklyHours(progress.diagnostic.weeklyHours);
  }, [progress.diagnostic]);

  const now = new Date();
  const baseYear = now.getFullYear();
  const targetYearOptions = [baseYear, baseYear + 1, baseYear + 2];
  const startYearOptions = [baseYear - 1, baseYear, baseYear + 1, baseYear + 2];
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);

  const scheduleInfo = useMemo(
    () =>
      generateReverseSchedule(
        config,
        progress.schedule.targetYear,
        progress.schedule.startYear,
        progress.schedule.startMonth
      ),
    [
      config,
      progress.schedule.targetYear,
      progress.schedule.startYear,
      progress.schedule.startMonth,
    ]
  );

  const completedCount = scheduleInfo.milestones.filter((m) =>
    progress.schedule.completedMilestoneIds.includes(m.id)
  ).length;
  const totalCount = scheduleInfo.milestones.length;
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const daysToExam = getDaysBetween(now, scheduleInfo.examDate);
  const daysToApp = getDaysBetween(now, scheduleInfo.applicationDeadline);

  const liveDiagnostic: DiagnosticState = useMemo(
    () => ({
      level,
      weakAreas,
      weeklyHours,
      completedAt: progress.diagnostic.completedAt,
    }),
    [level, weakAreas, weeklyHours, progress.diagnostic.completedAt]
  );

  const liveRecommendation = useMemo(
    () => buildPersonalizedRecommendation(config, liveDiagnostic),
    [config, liveDiagnostic]
  );

  const savedAllocation = useMemo(
    () => buildSubjectAllocation(config, progress, progress.diagnostic),
    [config, progress]
  );

  const liveAllocation = useMemo(
    () => buildSubjectAllocation(config, progress, liveDiagnostic),
    [config, progress, liveDiagnostic]
  );

  const totalWrongCount = progress.quiz.wrongQuestionIds.length;

  const toggleWeakArea = (id: WeakAreaId) => {
    setWeakAreas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setJustSaved(false);
  };

  const handleSaveDiagnostic = () => {
    onSaveDiagnostic({ level, weakAreas, weeklyHours });
    setJustSaved(true);
  };

  const openMaterialsTab = () => {
    setActiveSection('diagnostic');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Header + Segmented control */}
      <header className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#10243E] tracking-tight">
            学習計画・実力診断
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            8月申込・12月本番からの逆算ロードマップ、4科目の時間配分、レベル別の参考書提案をまとめて管理できます。
          </p>
        </div>

        <div
          role="tablist"
          aria-label="学習計画の切り替え"
          className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 bg-slate-200/75 rounded-xl gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'schedule'}
            onClick={() => setActiveSection('schedule')}
            className={`min-h-[44px] px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSection === 'schedule'
                ? 'bg-white text-[#10243E] shadow-xs'
                : 'text-slate-600 hover:text-[#10243E]'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>逆算スケジュール</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'diagnostic'}
            onClick={() => setActiveSection('diagnostic')}
            className={`min-h-[44px] px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSection === 'diagnostic'
                ? 'bg-white text-[#10243E] shadow-xs'
                : 'text-slate-600 hover:text-[#10243E]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span>実力診断・参考書</span>
          </button>
        </div>
      </header>

      {/* SECTION A: Reverse-calculated Schedule */}
      {activeSection === 'schedule' && (
        <div className="space-y-5 sm:space-y-6">
          {/* Date Controls Card */}
          <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600">
                  目標とする受験年
                </span>
                <select
                  value={progress.schedule.targetYear}
                  onChange={(e) =>
                    onUpdateScheduleDates({ targetYear: Number(e.target.value) })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#10243E] focus:outline-none focus:border-[#1D5AA6]"
                >
                  {targetYearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}年 12月試験
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 sm:contents gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600">
                    学習開始（年）
                  </span>
                  <select
                    value={progress.schedule.startYear}
                    onChange={(e) =>
                      onUpdateScheduleDates({ startYear: Number(e.target.value) })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#10243E] focus:outline-none focus:border-[#1D5AA6]"
                  >
                    {startYearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}年
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600">
                    学習開始（月）
                  </span>
                  <select
                    value={progress.schedule.startMonth}
                    onChange={(e) =>
                      onUpdateScheduleDates({
                        startMonth: Number(e.target.value),
                      })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#10243E] focus:outline-none focus:border-[#1D5AA6]"
                  >
                    {monthOptions.map((m) => (
                      <option key={m} value={m}>
                        {m}月開始
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Key calculated dates */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-3">
                <p className="text-[11px] font-medium text-slate-500">
                  願書申込締切（目安）
                </p>
                <p className="font-semibold text-[#10243E] mt-0.5 tabular-nums">
                  {progress.schedule.targetYear}年8月中旬頃
                </p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {daysToApp > 0
                    ? `今日から約 ${daysToApp} 日後`
                    : '申込時期を確認'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-3">
                <p className="text-[11px] font-medium text-slate-500">
                  本試験日（第2日曜目安）
                </p>
                <p className="font-semibold text-[#10243E] mt-0.5 tabular-nums">
                  {formatJapaneseDate(scheduleInfo.examDate)}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {daysToExam > 0 ? `今日からあと ${daysToExam} 日` : '試験日経過'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-3">
                <p className="text-[11px] font-medium text-slate-500">
                  確保できる学習期間
                </p>
                <p className="font-semibold text-[#10243E] mt-0.5 tabular-nums">
                  約 {scheduleInfo.totalMonths} ヶ月間
                </p>
                <p className="text-xs text-[#1D5AA6] mt-0.5 leading-snug">
                  {scheduleInfo.paceLabel}
                </p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#10243E]">
                  マイルストーン達成状況
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#1D5AA6] shrink-0">
                  {progressPercent}%（{completedCount} / {totalCount} 完了）
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1D5AA6] rounded-full transition-[width] duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </section>

          {/* 1-Cycle Reverse-Calculation & Daily Pace Card */}
          <CyclePaceCard
            pace={progress.pace ?? FALLBACK_PACE}
            totalTopics={IPPAN_DAILY_TOPICS.length}
            completedTopics={(progress.completedTopicIds ?? []).length}
            totalQuestions={config.questions.length}
            answeredQuestions={
              Object.keys(progress.quiz.attemptsByQuestion).length
            }
            daysToExam={daysToExam}
            onUpdatePace={(patch) => onUpdateStudyPace?.(patch)}
          />

          {/* 4-Subject Balance & Weak-area Linkage Card */}
          <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#10243E]">
                  4科目の学習配分と弱点連動
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  合算判定（専門：一基＋計質 ／ 共通：法規＋管理、各60%前後）と演習の誤答状況から、週{' '}
                  <span className="font-mono tabular-nums font-semibold text-[#10243E]">
                    約{savedAllocation.totalWeeklyHours}時間
                  </span>{' '}
                  の目安配分を算出しています。
                </p>
              </div>

              {onStartQuizSubject && totalWrongCount > 0 && (
                <button
                  type="button"
                  onClick={() => onStartQuizSubject('all', true)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold hover:bg-rose-100/70 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span className="tabular-nums">
                    弱点復習へ（{totalWrongCount}問）
                  </span>
                </button>
              )}
            </div>

            {/* Stacked balance bar */}
            <div
              className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100"
              role="img"
              aria-label="4科目の推奨学習時間配分バー"
            >
              {savedAllocation.items.map((item) =>
                item.sharePercent > 0 ? (
                  <div
                    key={item.id}
                    className={`${SUBJECT_BAR_COLORS[item.id] ?? 'bg-slate-400'} h-full transition-[width] duration-300 first:rounded-l-full last:rounded-r-full`}
                    style={{ width: `${item.sharePercent}%` }}
                    title={`${item.shortName}: ${item.sharePercent}%`}
                  />
                ) : null
              )}
            </div>

            {/* 4 subject rows */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedAllocation.items.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    item.isExempt
                      ? 'bg-slate-50/70 border-slate-200/70 opacity-75'
                      : item.wrongCount > 0
                        ? 'bg-white border-rose-200/90'
                        : 'bg-slate-50/50 border-slate-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          item.isExempt
                            ? 'bg-slate-300'
                            : (SUBJECT_DOT_COLORS[item.id] ?? 'bg-slate-400')
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#10243E] truncate">
                          {item.shortName}
                          <span className="ml-1.5 text-[11px] font-medium text-slate-500">
                            {item.groupLabel}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.fullName}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {item.isExempt ? (
                        <span className="text-xs font-semibold text-[#1D5AA6]">
                          免除対象
                        </span>
                      ) : (
                        <>
                          <p className="font-mono tabular-nums text-sm font-bold text-[#10243E] leading-tight">
                            {item.sharePercent}%
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            約{item.weeklyHoursEstimate}h/週
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-xs">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-600 tabular-nums">
                      <span>
                        演習 {item.answeredCount}/{item.totalQuestions}問
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>
                        正答率{' '}
                        {item.accuracyPercent !== null
                          ? `${item.accuracyPercent}%`
                          : '—'}
                      </span>
                      {item.focusTag && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span
                            className={`font-semibold ${
                              item.wrongCount > 0
                                ? 'text-rose-700'
                                : 'text-[#1D5AA6]'
                            }`}
                          >
                            {item.focusTag}
                          </span>
                        </>
                      )}
                    </div>

                    {onStartQuizSubject && !item.isExempt && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartQuizSubject(item.id, item.wrongCount > 0)
                        }
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 py-1 px-2 -mr-1 rounded-md transition-colors cursor-pointer ${
                          item.wrongCount > 0
                            ? 'text-rose-700 hover:bg-rose-50'
                            : 'text-[#1D5AA6] hover:bg-[#EFF5FC]'
                        }`}
                      >
                        {item.wrongCount > 0 ? '復習する →' : '演習へ →'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
              <span>
                配分・免除設定は「実力診断・参考書」タブの保存結果と連動します。
              </span>
              <button
                type="button"
                onClick={openMaterialsTab}
                className="inline-flex items-center gap-1 font-semibold text-[#1D5AA6] hover:underline self-start sm:self-auto cursor-pointer"
              >
                <BookMarked className="w-3.5 h-3.5 shrink-0" />
                <span>診断を変更・おすすめ参考書を見る</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </section>

          {/* Milestones List */}
          <section className="space-y-3" aria-label="逆算マイルストーン一覧">
            {scheduleInfo.milestones.map((ms) => {
              const checked = progress.schedule.completedMilestoneIds.includes(
                ms.id
              );
              const highlightBorder = ms.isExamMilestone
                ? 'border-[#10243E]'
                : ms.isApplicationMilestone
                  ? 'border-[#1D5AA6]'
                  : 'border-slate-200';

              return (
                <article
                  key={ms.id}
                  className={`rounded-2xl bg-white border ${highlightBorder} p-4 sm:p-5 transition-colors ${
                    checked ? 'bg-slate-50/80' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 sm:gap-3.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`${ms.title}を${checked ? '未完了に戻す' : '完了にする'}`}
                      onClick={() => onToggleMilestone(ms.id)}
                      className="min-h-[44px] min-w-[44px] -ml-2 -mt-2 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <span
                        className={`w-6 h-6 rounded-md border flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-[#1D5AA6] border-[#1D5AA6] text-white'
                            : 'bg-white border-slate-300 hover:border-[#1D5AA6]'
                        }`}
                      >
                        {checked && <Check className="w-4 h-4 stroke-[2.5]" />}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-semibold text-[#1D5AA6] tabular-nums">
                            {ms.periodLabel}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-slate-500">{ms.phaseLabel}</span>
                          {ms.isApplicationMilestone && (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-slate-300"
                              >
                                ·
                              </span>
                              <span className="font-semibold text-amber-800">
                                重要手続き
                              </span>
                            </>
                          )}
                          {ms.isExamMilestone && (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-slate-300"
                              >
                                ·
                              </span>
                              <span className="font-semibold text-[#10243E]">
                                本試験
                              </span>
                            </>
                          )}
                        </div>
                        <h3
                          className={`text-[15px] sm:text-base font-semibold leading-snug ${
                            checked
                              ? 'text-slate-500 line-through'
                              : 'text-[#10243E]'
                          }`}
                        >
                          {ms.title}
                        </h3>
                      </div>

                      <p className="text-[13.5px] sm:text-sm text-slate-600 leading-[1.7]">
                        {ms.description}
                      </p>

                      <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 pt-1 leading-relaxed">
                        {ms.tasks.map((task) => (
                          <li key={task} className="flex items-start gap-2">
                            <span className="text-slate-400 shrink-0">·</span>
                            <span>{task}</span>
                          </li>
                        ))}
                      </ul>

                      <p className="text-xs text-slate-500 pt-1">
                        重点科目：{ms.focusSubjects.join(' · ')}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      )}

      {/* SECTION B: Diagnostic & Personalized Material Recommendations */}
      {activeSection === 'diagnostic' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Diagnostic Form */}
          <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-5 sm:space-y-6">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-semibold text-[#10243E]">
                実力診断フォーム
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                選択すると右（スマホでは下）の学習戦略・科目配分・おすすめ参考書がリアルタイムに更新されます。
              </p>
            </div>

            {/* Q1: Level */}
            <fieldset className="space-y-2.5">
              <legend className="text-xs font-semibold text-[#10243E]">
                1. 現在の学習レベル
              </legend>
              <div className="space-y-2">
                {config.diagnostic.levels.map((opt) => {
                  const selected = level === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setLevel(opt.id);
                        setJustSaved(false);
                      }}
                      className={`w-full min-h-[52px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1D5AA6] bg-[#EFF5FC]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#10243E]">
                        {opt.label}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Q2: Weak Areas */}
            <fieldset className="space-y-2.5">
              <legend className="text-xs font-semibold text-[#10243E]">
                2. 苦手意識のある分野（複数選択可）
              </legend>
              <div className="space-y-2">
                {config.diagnostic.weakAreas.map((opt) => {
                  const selected = weakAreas.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleWeakArea(opt.id)}
                      className={`w-full min-h-[50px] px-3.5 py-3 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1D5AA6] bg-[#EFF5FC]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-[#1D5AA6] border-[#1D5AA6] text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {selected && (
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#10243E]">
                          {opt.label}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          {opt.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Q3: Weekly Hours */}
            <fieldset className="space-y-2.5">
              <legend className="text-xs font-semibold text-[#10243E]">
                3. 1週間の学習時間目安
              </legend>
              <div className="space-y-2">
                {config.diagnostic.weeklyHours.map((opt) => {
                  const selected = weeklyHours === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setWeeklyHours(opt.id);
                        setJustSaved(false);
                      }}
                      className={`w-full min-h-[50px] px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1D5AA6] bg-[#EFF5FC]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#10243E]">
                        {opt.label}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleSaveDiagnostic}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#10243E] text-white font-semibold text-sm hover:bg-[#1B365D] active:scale-[0.98] transition-all cursor-pointer"
              >
                診断結果を保存する
              </button>
              {justSaved && (
                <p className="text-xs text-emerald-700 font-medium text-center leading-relaxed">
                  診断結果を保存しました（ホーム・逆算スケジュールにも反映されます）
                </p>
              )}
            </div>
          </section>

          {/* Personalized Output */}
          <div className="lg:col-span-7 space-y-5">
            {/* Strategy summary */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-3">
              <p className="text-xs font-semibold text-[#1D5AA6]">
                あなたにおすすめの学習アプローチ
              </p>
              <h2 className="text-base sm:text-lg font-bold text-[#10243E] leading-snug">
                {liveRecommendation.headline}
              </h2>
              <p className="text-[13.5px] sm:text-sm text-slate-700 leading-[1.75]">
                {liveRecommendation.strategySummary}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 pt-3 border-t border-slate-100 leading-relaxed">
                {liveRecommendation.weeklyPlanHint}
              </p>

              {/* Compact live 4-subject share preview */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-[#10243E]">
                  推奨する4科目の時間配分（週 約{liveAllocation.totalWeeklyHours}
                  時間目安）
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {liveAllocation.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg bg-slate-50 border border-slate-200/70 px-2.5 py-2"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#10243E]">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            item.isExempt
                              ? 'bg-slate-300'
                              : (SUBJECT_DOT_COLORS[item.id] ?? 'bg-slate-400')
                          }`}
                        />
                        <span>{item.shortName}</span>
                      </div>
                      <p className="font-mono tabular-nums text-xs font-bold text-[#10243E] mt-1">
                        {item.isExempt ? '免除' : `${item.sharePercent}%`}
                      </p>
                      {!item.isExempt && (
                        <p className="text-[10.5px] text-slate-500 tabular-nums">
                          約{item.weeklyHoursEstimate}h/週
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Subject priority */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#10243E]">
                最適な科目の優先順位
              </h3>
              <ol className="divide-y divide-slate-100">
                {liveRecommendation.subjectPriority.map((item) => (
                  <li
                    key={item.shortName}
                    className="py-3 first:pt-0 last:pb-0 flex items-start gap-3"
                  >
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#1D5AA6] pt-1 shrink-0">
                      {String(item.rank).padStart(2, '0')}.
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 text-sm">
                        <span className="font-semibold text-[#10243E]">
                          {item.shortName}（{item.fullName}）
                        </span>
                        {item.isExempt && (
                          <span className="text-xs font-semibold text-[#1D5AA6]">
                            · 免除対象
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {item.note}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Recommended materials with compliant Amazon Associate links */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#10243E]">
                  おすすめ参考書・過去問リスト
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  レベル・苦手分野にマッチ度の高い順に表示しています。リンク先で最新の版・在庫・価格をご確認ください。
                </p>
              </div>

              {/* Compliant PR / Amazon Associate disclosure */}
              <p className="rounded-xl bg-slate-50 border border-slate-200/90 px-3.5 py-2.5 text-[11.5px] sm:text-xs text-slate-600 leading-relaxed">
                {AMAZON_PR_DISCLOSURE}
              </p>

              <div className="divide-y divide-slate-100">
                {liveRecommendation.recommendedMaterials.map(
                  ({ material, matchReason, priorityLabel }) => {
                    const { url, isDirectProduct } = buildAmazonAffiliateUrl(
                      material.id,
                      material.title
                    );
                    return (
                      <article
                        key={material.id}
                        className="py-4 sm:py-5 first:pt-1 last:pb-1 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span
                            className={`font-semibold ${
                              priorityLabel === '最優先'
                                ? 'text-[#1D5AA6]'
                                : 'text-slate-600'
                            }`}
                          >
                            {priorityLabel}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-slate-500">
                            {material.tier}
                          </span>
                        </div>

                        <div className="space-y-0.5">
                          <h4 className="text-sm sm:text-base font-bold text-[#10243E] leading-snug">
                            {material.title}
                          </h4>
                          <p className="text-xs text-slate-500">
                            {material.publisherOrType}
                          </p>
                        </div>

                        <p className="text-[13.5px] sm:text-sm text-slate-700 leading-[1.7]">
                          {material.description}
                        </p>

                        <div className="space-y-1 pt-0.5 text-xs leading-relaxed">
                          <p className="text-[#1D5AA6] font-medium">
                            提案理由：{matchReason}
                          </p>
                          <p className="text-slate-600">
                            <span className="font-semibold text-[#10243E]">
                              活用法：
                            </span>
                            {material.howToUse}
                          </p>
                        </div>

                        <div className="pt-1.5">
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-[#10243E]/20 bg-[#F8FAFC] text-[#10243E] text-xs sm:text-sm font-semibold hover:bg-[#EFF5FC] hover:border-[#1D5AA6] hover:text-[#1D5AA6] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2"
                          >
                            <span>
                              {isDirectProduct
                                ? 'Amazonで詳細を見る'
                                : 'Amazonで検索・詳細を見る'}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        </div>
                      </article>
                    );
                  }
                )}
              </div>

              <p className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                ※ リンク切れ防止のため、Amazon.co.jp の関連キーワード検索ページへ移動します。最新の改訂版・価格・評価は遷移先の公式ページでご確認ください。
              </p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
