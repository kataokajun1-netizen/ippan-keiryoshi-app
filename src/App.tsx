/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { BookOpen, CalendarCheck, Home, PenSquare } from 'lucide-react';
import { DEFAULT_QUALIFICATION } from './data/qualifications';
import type { SubjectId } from './data/types';
import { useUserProgress } from './hooks/useUserProgress';
import {
  AMAZON_PR_DISCLOSURE,
  AMAZON_PRIVACY_NOTE,
} from './config/affiliate';
import { HomeView, type AppTab } from './components/HomeView';
import { QuizView } from './components/QuizView';
import { GuideView } from './components/GuideView';
import { PlanView } from './components/PlanView';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'ホーム', icon: Home },
  { id: 'quiz', label: '問題演習', icon: PenSquare },
  { id: 'guide', label: '試験ガイド', icon: BookOpen },
  { id: 'plan', label: '学習計画', icon: CalendarCheck },
];

export default function App() {
  const qualification = DEFAULT_QUALIFICATION;
  const {
    state: progress,
    saveDiagnostic,
    updateScheduleDates,
    toggleMilestone,
    recordQuizAnswer,
    resetQuizProgress,
    toggleTopicCompleted,
    updateStudyPace,
    resetAllProgress,
  } = useUserProgress(qualification);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [quizSubject, setQuizSubject] = useState<SubjectId | 'all'>('all');
  const [quizReviewMode, setQuizReviewMode] = useState<boolean>(false);
  const [planSection, setPlanSection] = useState<'schedule' | 'diagnostic'>(
    'schedule'
  );

  const handleSwitchTab = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartQuizSubject = (
    subjectId: SubjectId | 'all',
    reviewMode = false
  ) => {
    setQuizSubject(subjectId);
    setQuizReviewMode(reviewMode);
    setActiveTab('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPlanSection = (section: 'schedule' | 'diagnostic') => {
    setPlanSection(section);
    setActiveTab('plan');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const wrongCount = progress.quiz.wrongQuestionIds.length;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#10243E] flex flex-col">
      {/* Compact non-sticky header to keep mobile sticky surface strictly <= 15% */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleSwitchTab('home')}
            className="text-base sm:text-lg font-bold tracking-tight text-[#10243E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {qualification.shortName} 合格ナビ
          </button>

          <nav
            aria-label="デスクトップナビゲーション"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSwitchTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#1D5AA6] font-semibold underline underline-offset-8 decoration-2'
                      : 'hover:text-[#10243E]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() =>
              handleStartQuizSubject('all', wrongCount > 0)
            }
            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#10243E] text-white text-xs font-semibold hover:bg-[#1B365D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {wrongCount > 0 ? `弱点復習 (${wrongCount})` : '演習を始める'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 sm:pb-28">
        {activeTab === 'home' && (
          <HomeView
            config={qualification}
            progress={progress}
            onNavigate={handleSwitchTab}
            onStartQuizSubject={handleStartQuizSubject}
            onOpenPlanSection={handleOpenPlanSection}
            onToggleTopicCompleted={toggleTopicCompleted}
            onResetAll={resetAllProgress}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizView
            config={qualification}
            progress={progress}
            initialSubject={quizSubject}
            initialReviewMode={quizReviewMode}
            onRecordAnswer={recordQuizAnswer}
            onResetQuiz={resetQuizProgress}
          />
        )}

        {activeTab === 'guide' && (
          <GuideView
            config={qualification}
            wrongCount={wrongCount}
            onPracticeSubject={(subjectId) =>
              handleStartQuizSubject(subjectId, false)
            }
            onStartQuizAll={(reviewMode = false) =>
              handleStartQuizSubject('all', reviewMode)
            }
            onOpenDiagnostic={() => handleOpenPlanSection('diagnostic')}
            onOpenSchedule={() => handleOpenPlanSection('schedule')}
            onOpenHome={() => handleSwitchTab('home')}
          />
        )}

        {activeTab === 'plan' && (
          <PlanView
            config={qualification}
            progress={progress}
            initialSection={planSection}
            onSaveDiagnostic={saveDiagnostic}
            onUpdateScheduleDates={updateScheduleDates}
            onToggleMilestone={toggleMilestone}
            onUpdateStudyPace={updateStudyPace}
            onStartQuizSubject={handleStartQuizSubject}
          />
        )}

        {activeTab !== 'quiz' && (
          <footer
            aria-label="運営表記・プライバシーについて"
            className="mt-8 pt-4 border-t border-slate-200/80 space-y-1.5 text-[11px] text-slate-500 leading-relaxed"
          >
            <p className="font-medium text-slate-600">{AMAZON_PR_DISCLOSURE}</p>
            <p>{AMAZON_PRIVACY_NOTE}</p>
          </footer>
        )}
      </main>

      {/* Fixed Bottom Navigation Bar (4 one-tap tabs) */}
      <nav
        aria-label="メインナビゲーション"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer relative ${
                  active
                    ? 'text-[#1D5AA6]'
                    : 'text-slate-500 hover:text-[#10243E]'
                }`}
              >
                <span className="relative flex items-center justify-center">
                  <Icon
                    className={`w-[21px] h-[21px] ${
                      active ? 'stroke-[2.3]' : 'stroke-[1.8]'
                    }`}
                  />
                  {item.id === 'quiz' && wrongCount > 0 && (
                    <span className="absolute -top-1.5 -right-3 font-mono tabular-nums text-[10px] font-bold text-rose-700">
                      {wrongCount}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[11px] leading-none whitespace-nowrap ${
                    active ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-[#1D5AA6] rounded-b-full"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
