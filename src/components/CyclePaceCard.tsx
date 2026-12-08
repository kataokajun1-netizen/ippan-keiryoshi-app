import { CheckCircle2, Minus, Plus, RotateCw, Sparkles } from 'lucide-react';
import type { PacePresetId, StudyPaceSettings } from '../data/types';
import {
  PACE_PRESETS,
  calculateCyclePace,
  resolveTargetDays,
} from '../utils/studyPlanner';

interface CyclePaceCardProps {
  pace: StudyPaceSettings;
  totalTopics: number;
  completedTopics: number;
  totalQuestions: number;
  answeredQuestions: number;
  daysToExam: number;
  onUpdatePace: (patch: Partial<StudyPaceSettings>) => void;
}

export function CyclePaceCard({
  pace,
  totalTopics,
  completedTopics,
  totalQuestions,
  answeredQuestions,
  daysToExam,
  onUpdatePace,
}: CyclePaceCardProps) {
  const summary = calculateCyclePace({
    pace,
    totalTopics,
    completedTopics,
    totalQuestions,
    answeredQuestions,
    daysToExam,
  });

  const handleSelectPreset = (presetId: PacePresetId) => {
    const nextDays = resolveTargetDays(presetId, pace.customDays, daysToExam);
    const topicBasis =
      summary.remainingTopics > 0 ? summary.remainingTopics : totalTopics;
    const questionBasis =
      summary.remainingQuestions > 0
        ? summary.remainingQuestions
        : totalQuestions;

    onUpdatePace({
      preset: presetId,
      dailyTopics: Math.max(1, Math.min(12, Math.ceil(topicBasis / nextDays))),
      dailyQuestions: Math.max(
        1,
        Math.min(50, Math.ceil(questionBasis / nextDays))
      ),
    });
  };

  const handleApplyRecommended = () => {
    onUpdatePace({
      dailyTopics: summary.recommendedDailyTopics,
      dailyQuestions: summary.recommendedDailyQuestions,
    });
  };

  const differsFromRecommended =
    pace.dailyTopics !== summary.recommendedDailyTopics ||
    pace.dailyQuestions !== summary.recommendedDailyQuestions;

  const isAllDone =
    summary.remainingTopics === 0 && summary.remainingQuestions === 0;

  return (
    <section
      id="cycle-pace-planner"
      aria-label="1周ペース逆算・調整"
      className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-5 scroll-mt-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#10243E]">
            <RotateCw className="w-4 h-4 text-[#1D5AA6] shrink-0" />
            <h2 className="text-base font-bold">
              1周ペースの逆算・調整
            </h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            目標期間を選ぶと、基礎テーマ（全{totalTopics}件）・問題演習（全{totalQuestions}問）を1周するための1日あたりの目安を自動計算します。
          </p>
        </div>
      </div>

      {/* Period presets */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#10243E]">
            1周したい目標期間
          </span>
          <span className="font-mono tabular-nums text-slate-500">
            設定：{summary.targetDays}日間
          </span>
        </div>

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2">
          {PACE_PRESETS.map((preset) => {
            const active = pace.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectPreset(preset.id)}
                className={`min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#10243E] border-[#10243E] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#1D5AA6] hover:bg-[#EFF5FC]/50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {pace.preset === 'custom' && (
          <div className="flex items-center gap-2.5 pt-1">
            <label
              htmlFor="custom-cycle-days"
              className="text-xs font-medium text-slate-600 shrink-0"
            >
              目標日数：
            </label>
            <input
              id="custom-cycle-days"
              type="number"
              min={1}
              max={365}
              inputMode="numeric"
              value={pace.customDays}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (!Number.isNaN(parsed) && parsed >= 1) {
                  onUpdatePace({ customDays: parsed });
                }
              }}
              className="w-24 min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white font-mono tabular-nums text-sm font-semibold text-[#10243E] focus:outline-none focus:border-[#1D5AA6]"
            />
            <span className="text-xs text-slate-600">日間</span>
          </div>
        )}
      </div>

      {/* Auto-calculated guideline bar */}
      <div className="rounded-xl bg-[#EFF5FC]/80 border border-[#1D5AA6]/20 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="space-y-0.5 text-xs">
          <p className="font-bold text-[#1D5AA6] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{summary.targetDays}日間で1周するための目安</span>
          </p>
          <p className="text-[#10243E] tabular-nums leading-relaxed">
            基礎テーマ{' '}
            <strong className="font-mono">
              {summary.recommendedDailyTopicsExact < 1
                ? `約${summary.recommendedDailyTopicsExact}/日（週${Math.max(1, Math.ceil(summary.recommendedDailyTopicsExact * 7))}件）`
                : `${summary.recommendedDailyTopics}テーマ/日`}
            </strong>
            <span aria-hidden="true" className="mx-1.5 text-slate-400">
              ·
            </span>
            問題演習{' '}
            <strong className="font-mono">
              {summary.recommendedDailyQuestions}問/日
            </strong>
          </p>
        </div>

        {differsFromRecommended && (
          <button
            type="button"
            onClick={handleApplyRecommended}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#1D5AA6]/30 text-[#1D5AA6] text-xs font-semibold hover:bg-[#1D5AA6] hover:text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            目安を反映
          </button>
        )}
      </div>

      {/* Manual daily steppers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Daily topics stepper */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#10243E]">
              1日の基礎テーマ数
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              {summary.completedTopics}/{summary.totalTopics} 完了
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="1日の基礎テーマ数を減らす"
              disabled={pace.dailyTopics <= 1}
              onClick={() =>
                onUpdatePace({ dailyTopics: Math.max(1, pace.dailyTopics - 1) })
              }
              className="w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center text-[#10243E] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="text-center">
              <span className="font-mono tabular-nums text-2xl font-bold text-[#10243E]">
                {pace.dailyTopics}
              </span>
              <span className="text-xs text-slate-600 ml-1">テーマ/日</span>
            </div>
            <button
              type="button"
              aria-label="1日の基礎テーマ数を増やす"
              disabled={pace.dailyTopics >= 12}
              onClick={() =>
                onUpdatePace({
                  dailyTopics: Math.min(12, pace.dailyTopics + 1),
                })
              }
              className="w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center text-[#10243E] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D5AA6] rounded-full transition-[width] duration-300"
                style={{ width: `${summary.topicPercent}%` }}
              />
            </div>
            <p className="text-[11.5px] text-slate-600 tabular-nums text-center">
              {summary.remainingTopics === 0
                ? '基礎テーマ 1周達成済み'
                : `残り ${summary.remainingTopics} テーマ → あと ${summary.estimatedTopicDays} 日（${summary.topicFinishLabel}）`}
            </p>
          </div>
        </div>

        {/* Daily questions stepper */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#10243E]">
              1日の問題演習数
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              {summary.answeredQuestions}/{summary.totalQuestions} 解答済
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="1日の問題演習数を減らす"
              disabled={pace.dailyQuestions <= 1}
              onClick={() =>
                onUpdatePace({
                  dailyQuestions: Math.max(1, pace.dailyQuestions - 1),
                })
              }
              className="w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center text-[#10243E] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="text-center">
              <span className="font-mono tabular-nums text-2xl font-bold text-[#10243E]">
                {pace.dailyQuestions}
              </span>
              <span className="text-xs text-slate-600 ml-1">問/日</span>
            </div>
            <button
              type="button"
              aria-label="1日の問題演習数を増やす"
              disabled={pace.dailyQuestions >= 50}
              onClick={() =>
                onUpdatePace({
                  dailyQuestions: Math.min(50, pace.dailyQuestions + 1),
                })
              }
              className="w-11 h-11 rounded-xl border border-slate-300 bg-white flex items-center justify-center text-[#10243E] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#10243E] rounded-full transition-[width] duration-300"
                style={{ width: `${summary.questionPercent}%` }}
              />
            </div>
            <p className="text-[11.5px] text-slate-600 tabular-nums text-center">
              {summary.remainingQuestions === 0
                ? '問題演習 1周達成済み'
                : `残り ${summary.remainingQuestions} 問 → あと ${summary.estimatedQuestionDays} 日（${summary.questionFinishLabel}）`}
            </p>
          </div>
        </div>
      </div>

      {/* Real-time completion forecast banner */}
      <div
        className={`rounded-xl px-3.5 py-3 border text-xs leading-relaxed flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 ${
          isAllDone || summary.isWithinTarget
            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
            : 'bg-amber-50/80 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold tabular-nums">
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${
              isAllDone || summary.isWithinTarget
                ? 'text-emerald-700'
                : 'text-amber-700'
            }`}
          />
          {isAllDone ? (
            <span>基礎テーマ・収録問題の 1 周を完了しています！</span>
          ) : (
            <span>
              現在のペースで 1 周まであと{' '}
              <strong className="font-mono text-sm">
                {summary.estimatedOverallDays}
              </strong>{' '}
              日（{summary.overallFinishLabel} 完了目安）
            </span>
          )}
        </div>

        {!isAllDone && (
          <span className="text-[11.5px] opacity-90 tabular-nums">
            {summary.isWithinTarget
              ? summary.possibleQuestionCycles >= 1.5
                ? `${summary.targetDays}日間で問題約 ${summary.possibleQuestionCycles} 周ペース`
                : `目標の ${summary.targetDays} 日以内に達成可能`
              : `目標より +${summary.overflowDays} 日超過（ペース調整をおすすめ）`}
          </span>
        )}
      </div>
    </section>
  );
}
