import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type {
  QualificationConfig,
  QuizQuestion,
  SubjectId,
  UserProgressState,
} from '../data/types';
import {
  ScientificText,
  parseExplanationSections,
} from './ScientificText';

interface QuizViewProps {
  config: QualificationConfig;
  progress: UserProgressState;
  initialSubject: SubjectId | 'all';
  initialReviewMode: boolean;
  onRecordAnswer: (
    questionId: string,
    selectedIndex: number,
    isCorrect: boolean
  ) => void;
  onResetQuiz: () => void;
}

const CHOICE_LABELS = ['A', 'B', 'C', 'D'] as const;

export function QuizView({
  config,
  progress,
  initialSubject,
  initialReviewMode,
  onRecordAnswer,
  onResetQuiz,
}: QuizViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'all'>(
    initialSubject
  );
  const [reviewMode, setReviewMode] = useState<boolean>(initialReviewMode);
  const [activeQuestionId, setActiveQuestionId] = useState<string>('');
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [cameFromSimilar, setCameFromSimilar] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const questionCardRef = useRef<HTMLElement | null>(null);

  const scrollToQuestionTop = () => {
    if (questionCardRef.current) {
      questionCardRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // 外部（ホームや試験ガイド）からの科目・復習モード指定を反映し、表示問題・解答状態も確実に初期化
  useEffect(() => {
    setSelectedSubject(initialSubject);
    setReviewMode(initialReviewMode);
    setActiveQuestionId('');
    setSelectedChoice(null);
    setCameFromSimilar(null);
    setConfirmReset(false);
  }, [initialSubject, initialReviewMode]);

  const subjectMap = useMemo(
    () => new Map(config.subjects.map((s) => [s.id, s])),
    [config.subjects]
  );

  const filteredQuestions = useMemo(() => {
    const base =
      selectedSubject === 'all'
        ? config.questions
        : config.questions.filter((q) => q.subjectId === selectedSubject);

    if (!reviewMode) return base;
    return base.filter((q) => progress.quiz.wrongQuestionIds.includes(q.id));
  }, [
    config.questions,
    selectedSubject,
    reviewMode,
    progress.quiz.wrongQuestionIds,
  ]);

  // 弱点復習モード中に正解しても、解説を読んでいる間はその問題を表示し続ける
  const activeQuestion: QuizQuestion | undefined = useMemo(() => {
    if (activeQuestionId) {
      const exact = config.questions.find((q) => q.id === activeQuestionId);
      if (exact) {
        if (selectedChoice !== null) return exact;
        if (cameFromSimilar !== null) return exact;
        if (filteredQuestions.some((q) => q.id === exact.id)) return exact;
      }
    }
    return filteredQuestions[0];
  }, [
    activeQuestionId,
    config.questions,
    filteredQuestions,
    selectedChoice,
    cameFromSimilar,
  ]);

  // 類題の取得（similarQuestionId を最優先し、万一未設定・自己参照の場合は同単元/同科目の別問題へフォールバック）
  const similarQuestion = useMemo(() => {
    if (!activeQuestion) return undefined;
    if (
      activeQuestion.similarQuestionId &&
      activeQuestion.similarQuestionId !== activeQuestion.id
    ) {
      const direct = config.questions.find(
        (q) => q.id === activeQuestion.similarQuestionId
      );
      if (direct) return direct;
    }
    return (
      config.questions.find(
        (q) =>
          q.id !== activeQuestion.id &&
          q.subjectId === activeQuestion.subjectId &&
          q.unit === activeQuestion.unit
      ) ??
      config.questions.find(
        (q) =>
          q.id !== activeQuestion.id &&
          q.subjectId === activeQuestion.subjectId
      )
    );
  }, [activeQuestion, config.questions]);

  const explanationSections = useMemo(
    () =>
      activeQuestion
        ? parseExplanationSections(activeQuestion.explanation)
        : [],
    [activeQuestion]
  );

  const currentIdxInList = activeQuestion
    ? filteredQuestions.findIndex((q) => q.id === activeQuestion.id)
    : -1;

  const handleFilterSubject = (subj: SubjectId | 'all') => {
    setSelectedSubject(subj);
    setReviewMode(false);
    setSelectedChoice(null);
    setCameFromSimilar(null);
    const nextList =
      subj === 'all'
        ? config.questions
        : config.questions.filter((q) => q.subjectId === subj);
    setActiveQuestionId(nextList[0]?.id ?? '');
  };

  const handleToggleReviewMode = () => {
    const nextReview = !reviewMode;
    setReviewMode(nextReview);
    setSelectedSubject('all');
    setSelectedChoice(null);
    setCameFromSimilar(null);
    const nextList = nextReview
      ? config.questions.filter((q) =>
          progress.quiz.wrongQuestionIds.includes(q.id)
        )
      : config.questions;
    setActiveQuestionId(nextList[0]?.id ?? '');
  };

  const handleSelectChoice = (index: number) => {
    if (!activeQuestion || selectedChoice !== null) return;
    setSelectedChoice(index);
    const isCorrect = index === activeQuestion.correctIndex;
    onRecordAnswer(activeQuestion.id, index, isCorrect);
  };

  const handleGoToSimilar = () => {
    if (!similarQuestion || !activeQuestion) return;
    if (similarQuestion.id === activeQuestion.id) return;

    // 科目フィルタが別科目を指している場合は類題の科目へ揃える
    if (
      selectedSubject !== 'all' &&
      selectedSubject !== similarQuestion.subjectId
    ) {
      setSelectedSubject(similarQuestion.subjectId);
    }

    setSelectedChoice(null);
    setCameFromSimilar(activeQuestion.unit);
    setActiveQuestionId(similarQuestion.id);
    requestAnimationFrame(() => scrollToQuestionTop());
  };

  const handleNextQuestion = () => {
    setSelectedChoice(null);
    setCameFromSimilar(null);
    if (filteredQuestions.length === 0) {
      setActiveQuestionId('');
      return;
    }
    if (currentIdxInList >= 0) {
      const nextIndex = (currentIdxInList + 1) % filteredQuestions.length;
      setActiveQuestionId(filteredQuestions[nextIndex].id);
    } else {
      setActiveQuestionId(filteredQuestions[0].id);
    }
    requestAnimationFrame(() => scrollToQuestionTop());
  };

  const handleJumpToQuestion = (qId: string) => {
    setActiveQuestionId(qId);
    setSelectedChoice(null);
    setCameFromSimilar(null);
    requestAnimationFrame(() => scrollToQuestionTop());
  };

  const wrongTotal = progress.quiz.wrongQuestionIds.length;
  const isAnswered = selectedChoice !== null;
  const isCorrect =
    activeQuestion !== undefined &&
    selectedChoice === activeQuestion.correctIndex;

  return (
    <div className="space-y-5">
      {/* Header + Mode Switcher */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#10243E] tracking-tight">
              問題演習・弱点復習
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              4択で即採点・詳しい解説つき。全問題に同単元の「類題ペア」を収録しています。
            </p>
          </div>
          <div className="text-xs text-slate-500 tabular-nums shrink-0">
            収録 {config.questions.length}問 · 累計正答率{' '}
            {progress.quiz.totalAnsweredCount > 0
              ? `${Math.round(
                  (progress.quiz.totalCorrectCount /
                    progress.quiz.totalAnsweredCount) *
                    100
                )}%`
              : '—'}
          </div>
        </div>

        {/* Interactive filter bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => handleFilterSubject('all')}
              className={`min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                !reviewMode && selectedSubject === 'all'
                  ? 'bg-white text-[#10243E] shadow-xs'
                  : 'text-slate-600 hover:text-[#10243E]'
              }`}
            >
              すべて ({config.questions.length})
            </button>
            {config.subjects.map((subj) => {
              const count = config.questions.filter(
                (q) => q.subjectId === subj.id
              ).length;
              const active = !reviewMode && selectedSubject === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => handleFilterSubject(subj.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#10243E] shadow-xs'
                      : 'text-slate-600 hover:text-[#10243E]'
                  }`}
                >
                  {subj.shortName} ({count})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleToggleReviewMode}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
              reviewMode
                ? 'bg-rose-700 text-white border-rose-700'
                : wrongTotal > 0
                  ? 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">弱点復習 ({wrongTotal})</span>
          </button>
        </div>
      </section>

      {/* Main layout: Question card + Index sidebar on desktop */}
      {!activeQuestion ? (
        <section className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#10243E]">
              {reviewMode
                ? '現在、間違えた問題はありません'
                : '該当する問題がありません'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {reviewMode
                ? '不正解の問題は自動でここにリストアップされ、正解すると一覧から外れます。通常演習で新しい問題に挑戦しましょう。'
                : '別の科目タブを選択して問題演習を開始してください。'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleFilterSubject('all')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10243E] text-white text-sm font-semibold hover:bg-[#1B365D] transition-colors cursor-pointer"
          >
            すべての問題を解く
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Active Question Card */}
          <article
            key={activeQuestion.id}
            ref={questionCardRef}
            className="lg:col-span-8 scroll-mt-4 rounded-2xl bg-white border border-slate-200 p-4 sm:p-7 space-y-5 sm:space-y-6"
          >
            {/* Unboxed Metadata */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span className="font-semibold text-[#1D5AA6]">
                  {subjectMap.get(activeQuestion.subjectId)?.shortName ??
                    activeQuestion.subjectId}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeQuestion.unit}</span>
                <span aria-hidden="true">·</span>
                <span>難易度: {activeQuestion.difficulty}</span>
                {currentIdxInList >= 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {currentIdxInList + 1} / {filteredQuestions.length}
                    </span>
                  </>
                )}
              </div>

              {cameFromSimilar && (
                <p className="text-xs font-medium text-[#1D5AA6] leading-relaxed">
                  類題モード：「{activeQuestion.unit}」の別パターン問題に切り替えました
                </p>
              )}
              {reviewMode && !cameFromSimilar && (
                <p className="text-xs font-medium text-rose-700 leading-relaxed">
                  弱点復習モード：正解すると復習リストから自動で解消されます
                </p>
              )}
            </div>

            {/* Question prompt */}
            <h2 className="text-[15px] sm:text-[17px] font-medium text-[#10243E] leading-[1.75] break-words">
              <ScientificText text={activeQuestion.question} />
            </h2>

            {/* 4 Choices */}
            <div className="space-y-2.5 sm:space-y-3" role="group" aria-label="解答選択肢">
              {activeQuestion.choices.map((choice, idx) => {
                const isThisSelected = selectedChoice === idx;
                const isThisCorrect = idx === activeQuestion.correctIndex;

                let stateClass =
                  'bg-white border-slate-200 text-[#10243E] hover:border-[#1D5AA6] hover:bg-[#EFF5FC]/50';
                let badgeClass = 'bg-slate-100 text-slate-700';
                let stateNote: string | null = null;
                let stateNoteClass = '';

                if (isAnswered) {
                  if (isThisCorrect) {
                    stateClass =
                      'bg-emerald-50 border-emerald-600 text-emerald-950';
                    badgeClass = 'bg-emerald-700 text-white';
                    stateNote = isThisSelected ? '正解（あなたの解答）' : '正解';
                    stateNoteClass = 'text-emerald-800';
                  } else if (isThisSelected && !isThisCorrect) {
                    stateClass = 'bg-rose-50 border-rose-600 text-rose-950';
                    badgeClass = 'bg-rose-700 text-white';
                    stateNote = 'あなたの解答';
                    stateNoteClass = 'text-rose-800';
                  } else {
                    stateClass =
                      'bg-slate-50/70 border-slate-200 text-slate-500';
                    badgeClass = 'bg-slate-200/80 text-slate-500';
                  }
                }

                return (
                  <button
                    key={`${activeQuestion.id}-${idx}`}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectChoice(idx)}
                    className={`w-full min-h-[56px] px-3.5 sm:px-4 py-3.5 rounded-xl border text-left flex items-start gap-3 sm:gap-3.5 transition-colors ${stateClass} ${
                      isAnswered
                        ? 'cursor-default'
                        : 'cursor-pointer active:scale-[0.99]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                    >
                      {CHOICE_LABELS[idx]}
                    </span>
                    <div className="flex-1 min-w-0 pt-0.5 space-y-1">
                      {stateNote && (
                        <span
                          className={`block text-[11px] font-bold tracking-wide leading-none ${stateNoteClass}`}
                        >
                          {stateNote}
                        </span>
                      )}
                      <span className="block text-[14px] sm:text-[15px] leading-[1.6] break-words">
                        <ScientificText text={choice} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback & Explanation */}
            {isAnswered && (
              <div className="pt-5 border-t border-slate-200 space-y-5">
                <div
                  className={`flex items-start gap-3 p-3.5 sm:p-4 rounded-xl border ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold leading-snug">
                      {isCorrect
                        ? '正解です'
                        : '不正解です（弱点復習リストに追加しました）'}
                    </p>
                    <p className="text-xs opacity-90 leading-[1.6] break-words">
                      正答：{CHOICE_LABELS[activeQuestion.correctIndex]}.{' '}
                      <ScientificText
                        text={activeQuestion.choices[activeQuestion.correctIndex]}
                      />
                    </p>
                  </div>
                </div>

                {/* Structured 3-part Explanation */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[#10243E]">解説</h3>

                  <div className="space-y-3.5">
                    {explanationSections.map((sec, sIdx) => (
                      <div
                        key={sIdx}
                        className="rounded-xl bg-slate-50/90 border border-slate-200/80 px-3.5 sm:px-4 py-3 space-y-1"
                      >
                        {sec.label && (
                          <p className="text-xs font-bold text-[#10243E] tracking-tight">
                            {sec.marker} {sec.label}
                          </p>
                        )}
                        <p className="text-[13.5px] sm:text-sm text-slate-700 leading-[1.8] break-words">
                          <ScientificText text={sec.body} />
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-[#EFF5FC]/80 border border-[#1D5AA6]/20 border-l-[3px] border-l-[#1D5AA6] px-3.5 sm:px-4 py-3 space-y-1">
                    <p className="text-xs font-bold text-[#1D5AA6]">
                      ③ 試験のポイント
                    </p>
                    <p className="text-[13.5px] sm:text-sm text-[#10243E] leading-[1.75] break-words">
                      <ScientificText text={activeQuestion.keyPoint} />
                    </p>
                  </div>
                </div>

                {/* Primary explanation actions: Similar Question & Next */}
                <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1">
                  {similarQuestion && (
                    <button
                      type="button"
                      onClick={handleGoToSimilar}
                      className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-[#1D5AA6] text-white font-semibold text-sm hover:bg-[#174885] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Shuffle className="w-4 h-4 shrink-0" />
                      <span>この問題の類題を解く</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="flex-1 min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#10243E] font-semibold text-sm hover:bg-slate-50 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>次の問題へ</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            )}
          </article>

          {/* Question List / Progress Navigator */}
          <aside className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-[#10243E]">
                {reviewMode ? '要復習の問題一覧' : '問題一覧'}
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {filteredQuestions.length} 問
              </span>
            </div>

            {filteredQuestions.length === 0 ? (
              <p className="text-xs text-slate-500">
                残りの要復習問題はありません。
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-1">
                {filteredQuestions.map((q, index) => {
                  const attempt = progress.quiz.attemptsByQuestion[q.id];
                  const isCurrent = q.id === activeQuestion.id;
                  const subjName =
                    subjectMap.get(q.subjectId)?.shortName ?? q.subjectId;
                  const statusLabel = attempt
                    ? attempt.isCorrect
                      ? '正解'
                      : '要復習'
                    : '未解答';
                  const statusColor = attempt
                    ? attempt.isCorrect
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                    : 'text-slate-400';

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleJumpToQuestion(q.id)}
                      className={`w-full py-3 px-2.5 min-h-[48px] text-left flex items-center justify-between gap-2 rounded-lg transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#EFF5FC] text-[#10243E]'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">
                          <span className="font-mono tabular-nums mr-1.5 text-slate-500">
                            {String(index + 1).padStart(2, '0')}.
                          </span>
                          {subjName} · <ScientificText text={q.patternLabel} />
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${statusColor}`}
                      >
                        {statusLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100">
              {confirmReset ? (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-rose-700 font-medium">
                    演習履歴を消去？
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onResetQuiz();
                        setSelectedChoice(null);
                        setCameFromSimilar(null);
                        setConfirmReset(false);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-700 text-white font-medium cursor-pointer"
                    >
                      消去
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 cursor-pointer"
                    >
                      戻る
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>正答率・復習リストをリセット</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
