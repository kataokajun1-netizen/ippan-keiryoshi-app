import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  ClipboardCheck,
  Compass,
  ExternalLink,
  Lightbulb,
  PenSquare,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AMAZON_PR_DISCLOSURE,
  buildAmazonAffiliateUrl,
} from '../config/affiliate';
import { IPPAN_DAILY_TOPICS } from '../data/dailyTopics';
import type { QualificationConfig, SubjectId } from '../data/types';

interface GuideViewProps {
  config: QualificationConfig;
  wrongCount?: number;
  onPracticeSubject: (subjectId: SubjectId) => void;
  onStartQuizAll?: (reviewMode?: boolean) => void;
  onOpenDiagnostic: () => void;
  onOpenSchedule?: () => void;
  onOpenHome?: () => void;
}

const SUBJECT_BADGE_STYLE: Record<string, string> = {
  ikki: 'bg-[#10243E] text-white',
  keishitsu: 'bg-[#1D5AA6] text-white',
  houki: 'bg-[#0F766E] text-white',
  kanri: 'bg-[#475569] text-white',
};

const SUBJECT_DOT_STYLE: Record<string, string> = {
  ikki: 'bg-[#10243E]',
  keishitsu: 'bg-[#1D5AA6]',
  houki: 'bg-[#0F766E]',
  kanri: 'bg-[#475569]',
};

const JUMP_LINKS = [
  { href: '#guide-workflow', num: '01', label: 'おすすめの進め方' },
  { href: '#guide-subjects', num: '02', label: '4科目と合格ライン' },
  { href: '#guide-overview', num: '03', label: '資格の全体像' },
  { href: '#guide-exemption', num: '04', label: '科目免除制度' },
  { href: '#guide-order', num: '05', label: '科目の勉強順' },
  { href: '#guide-materials', num: '06', label: '定番テキスト・問題集' },
];

export function GuideView({
  config,
  wrongCount = 0,
  onPracticeSubject,
  onStartQuizAll,
  onOpenDiagnostic,
  onOpenSchedule,
  onOpenHome,
}: GuideViewProps) {
  const {
    examScheduleRule,
    overview,
    subjects,
    exemptionRules,
    recommendedOrder,
    materials,
    questions,
  } = config;

  const totalTopics = IPPAN_DAILY_TOPICS.length;
  const totalQuestions = questions.length;

  const summaryRows = [
    { label: '試験実施日', value: examScheduleRule.examDateLabel },
    { label: '受験申込期間', value: examScheduleRule.applicationPeriodLabel },
    { label: '合格率の目安', value: examScheduleRule.passRateLabel },
    { label: '受験資格', value: examScheduleRule.eligibilityLabel },
    { label: '出題形式', value: examScheduleRule.totalFormatLabel },
  ];

  const workflowSteps = [
    {
      step: 'STEP 1',
      title: '基礎テーマで前提を押さえる',
      icon: BookOpenCheck,
      accent: 'text-[#1D5AA6] bg-[#EFF5FC]',
      points: [
        `全${totalTopics}テーマの要点カード（ひとこと要約・重要前提・よくある勘違い）を1〜2分で確認`,
        '「学習済みにする」を押すと次の未完了テーマへ自動で進むため、毎日迷わず1周できます',
      ],
      actionLabel: '今日の基礎テーマへ',
      onAction: onOpenHome,
    },
    {
      step: 'STEP 2',
      title: '問題演習でひっかけに慣れる',
      icon: PenSquare,
      accent: 'text-[#10243E] bg-slate-100',
      points: [
        `4科目の実践問題（全${totalQuestions}問）で、単位換算・法的区分・誤差要因をテンポよく確認`,
        '選択と同時に「即〇×判定＋解説・試験のポイント」が表示され、根拠まで定着します',
      ],
      actionLabel: '問題演習をはじめる',
      onAction: onStartQuizAll
        ? () => onStartQuizAll(false)
        : () => onPracticeSubject('ikki'),
    },
    {
      step: 'STEP 3',
      title: '弱点復習と1周ペース調整',
      icon: SlidersHorizontal,
      accent: 'text-[#0F766E] bg-teal-50',
      points: [
        '間違えた問題は自動で弱点リストに蓄積。スキマ時間に誤答だけを集中して潰せます',
        '学習計画では「1週間〜3か月・試験日まで・日数指定」と1日のテーマ数／問題数を調整して1周を逆算できます',
      ],
      actionLabel:
        wrongCount > 0 ? `弱点を復習（${wrongCount}問）` : 'ペース調整・計画へ',
      onAction:
        wrongCount > 0 && onStartQuizAll
          ? () => onStartQuizAll(true)
          : onOpenSchedule ?? onOpenDiagnostic,
      isReviewHighlight: wrongCount > 0 && Boolean(onStartQuizAll),
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* Header & Mobile-friendly Jump Navigation */}
      <header className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <p className="text-[11.5px] font-semibold text-[#1D5AA6]">
            {config.authority}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#10243E] tracking-tight">
            {config.name} 試験ガイド
          </h1>
          <p className="text-[13px] sm:text-sm text-slate-600 leading-[1.7] max-w-2xl">
            このアプリの使い方・4科目の特徴と合格ライン・免除制度・勉強順を短時間で確認できます。
          </p>
        </div>

        {/* Compact 2-column (mobile) / inline-wrap (desktop) index */}
        <nav
          aria-label="ガイド目次"
          className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-1"
        >
          {JUMP_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium text-[#10243E] hover:border-[#1D5AA6] hover:bg-[#EFF5FC] hover:text-[#1D5AA6] transition-colors flex items-center gap-1.5"
            >
              <span className="font-mono text-[10.5px] font-bold text-[#1D5AA6] shrink-0">
                {item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </a>
          ))}
        </nav>
      </header>

      {/* 01. Recommended App Workflow (matches current features) */}
      <section
        id="guide-workflow"
        className="scroll-mt-4 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#10243E]">
              <Compass className="w-4 h-4 text-[#1D5AA6] shrink-0" />
              <h2 className="text-base sm:text-lg font-bold">
                01. おすすめの進め方（合格ナビ活用法）
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              「基礎インプット → 問題演習 → 弱点復習」の3ステップを、自分の期間に合わせて1周させるのが最短です。
            </p>
          </div>
          {onOpenSchedule && (
            <button
              type="button"
              onClick={onOpenSchedule}
              className="text-xs font-semibold text-[#1D5AA6] hover:underline whitespace-nowrap self-start sm:self-auto cursor-pointer py-0.5"
            >
              1周ペースを設定する →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          {workflowSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl bg-slate-50/70 border border-slate-200/80 p-3.5 sm:p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${item.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-[10.5px] font-bold text-[#1D5AA6] leading-none">
                        {item.step}
                      </p>
                      <h3 className="text-sm font-bold text-[#10243E] leading-snug mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-[12.5px] sm:text-[13px] text-slate-700 leading-[1.65]">
                    {item.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="text-[#1D5AA6] font-bold mt-0.5 shrink-0"
                        >
                          ·
                        </span>
                        <span className="min-w-0">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {item.onAction && (
                  <button
                    type="button"
                    onClick={item.onAction}
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors active:scale-[0.99] cursor-pointer ${
                      item.isReviewHighlight
                        ? 'bg-rose-600 text-white hover:bg-rose-500'
                        : 'bg-white border border-slate-200 text-[#10243E] hover:border-[#1D5AA6] hover:text-[#1D5AA6] hover:bg-[#EFF5FC]/60'
                    }`}
                  >
                    {item.isReviewHighlight && (
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 02. 4 Subjects & Passing Lines */}
      <section id="guide-subjects" className="scroll-mt-4 space-y-3.5 sm:space-y-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#10243E]">
            02. 4科目と合格ラインの目安
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-600 leading-[1.7]">
            {examScheduleRule.passingRuleSummary}
          </p>

          {/* Compact 2-group visual summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
            <div className="rounded-xl bg-[#EFF5FC]/70 border border-[#1D5AA6]/15 px-3.5 py-2.5 space-y-0.5">
              <p className="font-bold text-[#10243E]">
                専門科目グループ（計50問）
              </p>
              <p className="text-slate-600 leading-relaxed">
                一基（25問）＋ 計質（25問）の合算で{' '}
                <strong className="font-mono text-[#1D5AA6]">60%前後</strong>
              </p>
            </div>
            <div className="rounded-xl bg-teal-50/70 border border-teal-700/15 px-3.5 py-2.5 space-y-0.5">
              <p className="font-bold text-[#10243E]">
                共通科目グループ（計50問）
              </p>
              <p className="text-slate-600 leading-relaxed">
                法規（25問）＋ 管理（25問）の合算で{' '}
                <strong className="font-mono text-[#0F766E]">60%前後</strong>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {subjects.map((subject) => {
            const appQuestionCount = questions.filter(
              (q) => q.subjectId === subject.id
            ).length;
            const appTopicCount = IPPAN_DAILY_TOPICS.filter(
              (t) => t.subjectId === subject.id
            ).length;

            return (
              <article
                key={subject.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`font-bold px-2 py-0.5 rounded-md ${
                          SUBJECT_BADGE_STYLE[subject.id] ??
                          'bg-slate-600 text-white'
                        }`}
                      >
                        {subject.shortName}
                      </span>
                      <span className="font-medium text-slate-600">
                        {subject.categoryGroup}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500 tabular-nums">
                        本試験 {subject.questionCount}問
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500">
                        難易度: {subject.difficulty}
                      </span>
                    </div>
                    <h3 className="text-[15px] sm:text-base font-bold text-[#10243E] leading-snug">
                      {subject.fullName}
                    </h3>
                  </div>

                  <p className="text-[13px] sm:text-sm text-slate-700 leading-[1.7]">
                    {subject.summary}
                  </p>

                  {/* Compact spec row */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2.5 grid grid-cols-2 gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-[10.5px] text-slate-500">
                        合格ライン目安
                      </p>
                      <p className="mt-0.5 font-semibold text-[#10243E] leading-snug">
                        {subject.passingLine}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10.5px] text-slate-500">
                        学習時間の目安
                      </p>
                      <p className="mt-0.5 font-semibold text-[#10243E] tabular-nums leading-snug">
                        {subject.recommendedHours}
                      </p>
                    </div>
                  </div>

                  {/* Key topics */}
                  <div className="space-y-1.5">
                    <p className="text-[11.5px] font-bold text-[#10243E]">
                      主な出題範囲
                    </p>
                    <ul className="space-y-1 text-[12.5px] sm:text-[13px] text-slate-700 leading-[1.6]">
                      {subject.keyTopics.map((topic) => (
                        <li key={topic} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="text-slate-400 shrink-0"
                          >
                            ·
                          </span>
                          <span className="min-w-0">{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Study tip highlight */}
                  <div className="rounded-xl bg-amber-50/75 border border-amber-200/75 px-3 py-2.5 flex items-start gap-2">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-950/90 leading-[1.65] min-w-0">
                      <span className="font-bold text-amber-900">
                        攻略のコツ：
                      </span>
                      {subject.studyTip}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] text-slate-500 tabular-nums text-center">
                    アプリ収録：問題 {appQuestionCount}問 · 基礎テーマ{' '}
                    {appTopicCount}件
                  </p>
                  <button
                    type="button"
                    onClick={() => onPracticeSubject(subject.id)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EFF5FC] text-[#1D5AA6] font-semibold text-xs sm:text-sm hover:bg-[#E1ECFA] active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>「{subject.shortName}」の問題を解く</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 03. Qualification Overview */}
      <section
        id="guide-overview"
        className="scroll-mt-4 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-5"
      >
        <div className="space-y-1.5">
          <h2 className="text-base sm:text-lg font-bold text-[#10243E]">
            03. {config.name}とはどんな資格か
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-700 leading-[1.75]">
            {overview.whatIsIt}
          </p>
        </div>

        {/* Basic spec rows */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="rounded-xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-2.5 space-y-0.5"
            >
              <dt className="text-[11px] font-medium text-slate-500">
                {row.label}
              </dt>
              <dd className="text-[13px] sm:text-sm font-semibold text-[#10243E] leading-snug">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          <div className="rounded-xl border border-slate-200/80 p-3.5 sm:p-4 space-y-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#10243E]">
              主な活躍フィールド
            </h3>
            <ul className="space-y-1.5 text-[12.5px] sm:text-[13.5px] text-slate-700 leading-[1.65]">
              {overview.careerFields.map((field) => (
                <li key={field} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="text-[#1D5AA6] font-mono text-xs mt-0.5 shrink-0"
                  >
                    —
                  </span>
                  <span className="min-w-0">{field}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 sm:p-4 space-y-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#10243E]">
              取得するメリット
            </h3>
            <ul className="space-y-1.5 text-[12.5px] sm:text-[13.5px] text-slate-700 leading-[1.65]">
              {overview.merits.map((merit) => (
                <li key={merit} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="text-[#1D5AA6] font-mono text-xs mt-0.5 shrink-0"
                  >
                    —
                  </span>
                  <span className="min-w-0">{merit}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 04. Exemption System */}
      <section
        id="guide-exemption"
        className="scroll-mt-4 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-3.5"
      >
        <div className="flex items-center gap-2 text-[#10243E]">
          <ShieldCheck className="w-4 h-4 text-[#1D5AA6] shrink-0" />
          <h2 className="text-base sm:text-lg font-bold">
            04. 科目免除制度と注意点
          </h2>
        </div>

        <div className="space-y-2.5">
          {exemptionRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl bg-slate-50/70 border border-slate-200/80 p-3.5 sm:p-4 space-y-1"
            >
              <p className="text-[11px] font-semibold text-[#1D5AA6]">
                対象：{rule.targetPerson}
              </p>
              <p className="text-sm sm:text-[15px] font-bold text-[#10243E] leading-snug">
                {rule.exemptSubjects}
              </p>
              <p className="text-[12.5px] sm:text-[13.5px] text-slate-600 leading-[1.65] pt-0.5">
                {rule.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 05. Recommended Study Order */}
      <section
        id="guide-order"
        className="scroll-mt-4 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-[#10243E]">
              05. 科目の勉強順（標準ルート）
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              初学者向けの目安です。経歴や免除状況に合わせた配分は「実力診断」で反映できます。
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDiagnostic}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EFF5FC] text-[#1D5AA6] text-xs sm:text-sm font-semibold hover:bg-[#E1ECFA] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span>自分用の順番を診断する</span>
          </button>
        </div>

        <ol className="space-y-2.5">
          {recommendedOrder.map((step) => {
            const matchedSubject = subjects.find(
              (s) => s.shortName === step.subjectShortName
            );
            return (
              <li
                key={step.step}
                className="rounded-xl border border-slate-200/80 p-3.5 sm:p-4 flex items-start gap-3"
              >
                <span className="w-7 h-7 rounded-lg bg-[#10243E] text-white font-mono tabular-nums text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {String(step.step).padStart(2, '0')}
                </span>
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#10243E]">
                        {matchedSubject && (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              SUBJECT_DOT_STYLE[matchedSubject.id] ??
                              'bg-slate-400'
                            }`}
                          />
                        )}
                        {step.subjectShortName}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-[11.5px]">
                        目安：{step.durationHint}
                      </span>
                    </div>
                    {matchedSubject && (
                      <button
                        type="button"
                        onClick={() => onPracticeSubject(matchedSubject.id)}
                        className="text-[11.5px] font-semibold text-[#1D5AA6] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        演習へ →
                      </button>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-[15px] font-bold text-[#10243E] leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-[12.5px] sm:text-[13.5px] text-slate-600 leading-[1.65]">
                    {step.reason}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 06. Standard Textbooks & Past-Exam Collections */}
      <section
        id="guide-materials"
        className="scroll-mt-4 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-[#10243E]">
              06. 試験対策の定番テキスト・問題集
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              本アプリの演習と併用しやすい代表的な学習教材です。まずは過去問集と基礎テキスト各1冊から揃えるのがおすすめです。
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDiagnostic}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EFF5FC] text-[#1D5AA6] text-xs sm:text-sm font-semibold hover:bg-[#E1ECFA] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span>自分に合う順に絞り込む</span>
          </button>
        </div>

        <p className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2 text-[11px] sm:text-xs text-slate-600 leading-relaxed">
          {AMAZON_PR_DISCLOSURE}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {materials.map((material) => {
            const { url, isDirectProduct } = buildAmazonAffiliateUrl(
              material.id,
              material.title
            );
            return (
              <article
                key={material.id}
                className="rounded-xl border border-slate-200/85 bg-slate-50/40 p-3.5 sm:p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {material.tier}
                  </p>
                  <h3 className="text-sm font-bold text-[#10243E] leading-snug">
                    {material.title}
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    {material.publisherOrType}
                  </p>
                  <p className="text-[12.5px] text-slate-600 leading-[1.65] pt-0.5">
                    {material.description}
                  </p>
                </div>

                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300/90 bg-white text-[#10243E] text-xs font-semibold hover:bg-[#EFF5FC] hover:border-[#1D5AA6] hover:text-[#1D5AA6] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <span>
                    {isDirectProduct
                      ? 'Amazonで詳細を見る'
                      : 'Amazonで検索する'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </article>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          ※ リンク切れ防止のため、個別URL未設定の教材は Amazon.co.jp の関連検索ページへ移動します。最新の改訂版・在庫・価格は遷移先でご確認ください。
        </p>
      </section>

      {/* Bottom Action Strip: Smooth transition after reading */}
      <section
        aria-label="次のアクション"
        className="rounded-2xl bg-[#10243E] text-white p-4 sm:p-6 space-y-3.5"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-300">
            まずは1テーマ・1問から
          </p>
          <h2 className="text-base sm:text-lg font-bold leading-snug">
            ガイドを確認したら、さっそく学習をはじめましょう
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() =>
              onStartQuizAll
                ? onStartQuizAll(false)
                : onPracticeSubject('ikki')
            }
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white text-[#10243E] text-xs sm:text-sm font-bold hover:bg-slate-100 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PenSquare className="w-4 h-4 text-[#1D5AA6] shrink-0" />
            <span>問題演習をはじめる</span>
          </button>

          {onOpenHome && (
            <button
              type="button"
              onClick={onOpenHome}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-semibold hover:bg-white/15 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BookOpenCheck className="w-4 h-4 shrink-0" />
              <span>今日の基礎テーマへ</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSchedule ?? onOpenDiagnostic}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-semibold hover:bg-white/15 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4 shrink-0" />
            <span>1周ペース・計画を開く</span>
          </button>
        </div>
      </section>
    </div>
  );
}
