import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import {
  IPPAN_DAILY_TOPICS,
  getTodayTopicIndex,
} from '../data/dailyTopics';
import type { SubjectId } from '../data/types';
import { ScientificText } from './ScientificText';

interface DailyTopicSectionProps {
  completedTopicIds: string[];
  dailyTopics?: number;
  onToggleTopicCompleted: (topicId: string) => void;
  onPracticeSubject: (subjectId: SubjectId) => void;
  onOpenPaceSettings?: () => void;
}

const SUBJECT_BADGE_STYLE: Record<string, string> = {
  ikki: 'bg-[#10243E] text-white',
  keishitsu: 'bg-[#1D5AA6] text-white',
  houki: 'bg-[#0F766E] text-white',
  kanri: 'bg-[#475569] text-white',
};

export function DailyTopicSection({
  completedTopicIds,
  dailyTopics = 1,
  onToggleTopicCompleted,
  onPracticeSubject,
  onOpenPaceSettings,
}: DailyTopicSectionProps) {
  const topics = IPPAN_DAILY_TOPICS;
  const todayIndex = getTodayTopicIndex(topics.length);
  const [currentIndex, setCurrentIndex] = useState<number>(todayIndex);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const topic = topics[currentIndex] ?? topics[0];
  if (!topic) return null;

  const isToday = currentIndex === todayIndex;
  const isCompleted = completedTopicIds.includes(topic.id);
  const completedCount = topics.filter((t) =>
    completedTopicIds.includes(t.id)
  ).length;
  const remainingCount = Math.max(0, topics.length - completedCount);
  const safeDailyTopics = Math.max(1, dailyTopics);
  const daysLeftForCycle =
    remainingCount > 0 ? Math.ceil(remainingCount / safeDailyTopics) : 0;
  const cyclePercent =
    topics.length > 0 ? Math.round((completedCount / topics.length) * 100) : 0;

  const handlePrev = () => {
    setStatusNote(null);
    setCurrentIndex((prev) => (prev - 1 + topics.length) % topics.length);
  };

  const handleNext = () => {
    setStatusNote(null);
    setCurrentIndex((prev) => (prev + 1) % topics.length);
  };

  const handleJumpToday = () => {
    setStatusNote(null);
    setCurrentIndex(todayIndex);
  };

  const handleToggleCompleted = () => {
    onToggleTopicCompleted(topic.id);

    if (isCompleted) {
      setStatusNote(null);
      return;
    }

    const nextCompletedSet = new Set([...completedTopicIds, topic.id]);
    let nextUncompletedIndex = -1;
    for (let offset = 1; offset < topics.length; offset += 1) {
      const candidateIndex = (currentIndex + offset) % topics.length;
      const candidate = topics[candidateIndex];
      if (candidate && !nextCompletedSet.has(candidate.id)) {
        nextUncompletedIndex = candidateIndex;
        break;
      }
    }

    if (nextUncompletedIndex !== -1) {
      setCurrentIndex(nextUncompletedIndex);
      setStatusNote(
        `#${String(currentIndex + 1).padStart(2, '0')}を学習済みにしました。次の未完了テーマを表示しています。`
      );
    } else {
      setStatusNote(`全${topics.length}テーマの1周を完了しました！`);
    }
  };

  return (
    <section
      aria-label="今日の基礎1テーマ"
      className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-4"
    >
      {/* Header row */}
      <div className="space-y-3 pb-3 border-b border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpenCheck className="w-4 h-4 text-[#1D5AA6] shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-[#10243E] truncate">
              今日の基礎1テーマ
            </h2>
            {isToday && (
              <span className="text-[10.5px] font-bold text-[#1D5AA6] bg-[#EFF5FC] px-2 py-0.5 rounded-md shrink-0">
                TODAY
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 text-xs text-slate-500 tabular-nums shrink-0">
            {!isToday && (
              <button
                type="button"
                onClick={handleJumpToday}
                className="text-[#1D5AA6] font-semibold hover:underline cursor-pointer"
              >
                今日に戻る
              </button>
            )}
            {onOpenPaceSettings && (
              <button
                type="button"
                onClick={onOpenPaceSettings}
                className="inline-flex items-center gap-1 text-[#1D5AA6] font-semibold hover:underline cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>ペース調整 →</span>
              </button>
            )}
          </div>
        </div>

        {/* Full-cycle progress bar */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11.5px] tabular-nums">
            <span className="text-slate-600">
              <strong className="font-mono font-bold text-[#10243E]">
                {completedCount} / {topics.length}
              </strong>{' '}
              テーマ完了
              <span aria-hidden="true" className="mx-1.5 text-slate-300">
                ·
              </span>
              {remainingCount > 0 ? (
                <span className="font-semibold text-[#1D5AA6]">
                  1周まであと {daysLeftForCycle} 日
                </span>
              ) : (
                <span className="font-semibold text-emerald-700">1周完了</span>
              )}
            </span>
            <span className="text-[11px] text-slate-500">
              1日 {safeDailyTopics} テーマ設定
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                remainingCount === 0 ? 'bg-emerald-600' : 'bg-[#1D5AA6]'
              }`}
              style={{ width: `${cyclePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Inline auto-advance confirmation note */}
      {statusNote && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 flex items-center gap-2 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span className="min-w-0 leading-relaxed">{statusNote}</span>
        </div>
      )}

      {/* Topic header & core takeaway */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                SUBJECT_BADGE_STYLE[topic.subjectId] ?? 'bg-slate-600 text-white'
              }`}
            >
              {topic.subjectShortName}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
              <Clock className="w-3 h-3 shrink-0" />
              約{topic.readingMinutes}分
            </span>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              #{String(currentIndex + 1).padStart(2, '0')} / {topics.length}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="前のテーマへ"
              className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-[#10243E] active:scale-95 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="次のテーマへ"
              className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-[#10243E] active:scale-95 transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <h3 className="text-[16px] sm:text-lg font-bold text-[#10243E] leading-snug">
          <ScientificText text={topic.title} />
        </h3>

        {/* ひとことで言うと */}
        <div className="rounded-xl bg-[#EFF5FC]/80 border border-[#1D5AA6]/15 px-3.5 py-2.5 space-y-0.5">
          <p className="text-[11px] font-bold text-[#1D5AA6]">
            ひとことで言うと
          </p>
          <p className="text-[13.5px] sm:text-sm font-medium text-[#10243E] leading-[1.7] break-words">
            <ScientificText text={topic.summary} />
          </p>
        </div>
      </div>

      {/* Key points */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-[#10243E]">
          押さえるべき前提・要点
        </p>
        <ul className="space-y-2 text-[13px] sm:text-sm text-slate-700 leading-[1.7]">
          {topic.keyPoints.map((point, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-md bg-slate-100 text-[#10243E] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1 break-words">
                <ScientificText text={point} />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Common pitfall */}
      <div className="rounded-xl bg-amber-50/75 border border-amber-200/80 px-3.5 py-2.5 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="min-w-0 space-y-0.5">
          <p className="text-[11px] font-bold text-amber-900">
            よくある勘違い・ひっかけ
          </p>
          <p className="text-[12.5px] sm:text-[13px] text-amber-950/90 leading-[1.65] break-words">
            <ScientificText text={topic.pitfall} />
          </p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleToggleCompleted}
          aria-pressed={isCompleted}
          className={`min-h-[46px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer sm:min-w-[170px] ${
            isCompleted
              ? 'bg-emerald-50 border-emerald-600 text-emerald-900 hover:bg-emerald-100/70'
              : 'bg-white border-slate-300 text-[#10243E] hover:bg-slate-50'
          }`}
        >
          <span
            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
              isCompleted
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-400'
            }`}
          >
            {isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
          </span>
          <span>{isCompleted ? '学習済み' : '学習済みにする'}</span>
        </button>

        <button
          type="button"
          onClick={() => onPracticeSubject(topic.subjectId)}
          className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#10243E] text-white text-xs sm:text-sm font-semibold hover:bg-[#1B365D] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>このテーマの問題を解く（{topic.subjectShortName}）</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </section>
  );
}
