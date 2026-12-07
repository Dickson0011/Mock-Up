import React, { Suspense, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CodingLabView } from '@/components/bank/CodingLabView';
import { MCQsView } from '@/components/bank/MCQsView';
import { SyncBankModal } from '@/components/bank/SyncBankModal';
import { ConceptMasteryMatrix } from '@/components/dashboard/ConceptMasteryMatrix';
import { DrillLauncher } from '@/components/dashboard/DrillLauncher';
import { DrillSummary } from '@/components/dashboard/DrillSummary';
import { ProgressiveHero } from '@/components/dashboard/ProgressiveHero';
import { ReadinessKPIs } from '@/components/dashboard/ReadinessKPIs';
import { RecentAttemptsTable } from '@/components/dashboard/RecentAttemptsTable';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { TopNav, type AppView } from '@/components/layout/TopNav';
import { MCQArena } from '@/components/mcq/MCQArena';
import { PrepProfileModal } from '@/components/profile/PrepProfileModal';
import {
  generateBaselineDiagnosticQueue,
  generateMCQSprintQueue,
  generateMockInterviewQueue,
  type DailyPlanStep,
} from '@/engine/telemetry';
import { AppStateProvider, useAppState } from '@/hooks/useAppState';
import { useDrillSession } from '@/hooks/useDrillSession';
import type { CodingChallenge, ConceptTag, QuestionItem } from '@/types/schema';

const CodingWorkspace = React.lazy(() =>
  import('@/components/workspace/CodingWorkspace').then((m) => ({
    default: m.CodingWorkspace,
  }))
);

interface ToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'pass' | 'fail';
}

function ForgeAppContent() {
  const {
    mcqs,
    challenges,
    storageState,
    effectiveTagStats,
    snapshotBaselineScores,
  } = useAppState();
  const {
    session: drillSession,
    startQueue,
    startDrill,
    advanceDrill,
    clearDrill,
  } = useDrillSession();

  const [view, setView] = useState<AppView>('dashboard');
  const [returnView, setReturnView] = useState<'dashboard' | 'mcqs' | 'coding-lab'>('dashboard');
  const [activeQuestion, setActiveQuestion] = useState<QuestionItem | null>(null);
  const [mcqTagFilter, setMcqTagFilter] = useState<'all' | ConceptTag>('all');
  const [codingTagFilter, setCodingTagFilter] = useState<'all' | ConceptTag>('all');
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(
    () => !storageState.profile.onboardingCompleted
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function notify(text: string, tone: ToastMessage['tone'] = 'neutral') {
    setToast({ id: Date.now(), text, tone });
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view, activeQuestion?.id]);

  function openSingleQuestion(
    q: QuestionItem,
    origin: 'dashboard' | 'mcqs' | 'coding-lab' = q.type === 'mcq' ? 'mcqs' : 'coding-lab'
  ) {
    clearDrill();
    setReturnView(origin);
    setActiveQuestion(q);
    setView(q.type === 'mcq' ? 'mcq' : 'coding');
  }

  function handleLaunchDrill(size: 5 | 10, focusTag?: ConceptTag) {
    const first = startDrill(
      mcqs,
      challenges,
      storageState,
      effectiveTagStats,
      size,
      focusTag
    );
    if (!first) {
      notify('No questions available for drill.', 'fail');
      return;
    }
    setActiveQuestion(first);
    setView('drill');
  }

  function handleLaunchBaseline() {
    const queue = generateBaselineDiagnosticQueue(mcqs, storageState);
    const first = startQueue(
      'baseline',
      'Baseline Diagnostic',
      queue,
      effectiveTagStats
    );
    if (!first) {
      notify('No diagnostic questions available.', 'fail');
      return;
    }
    setActiveQuestion(first);
    setView('drill');
  }

  function handleLaunchSprint(size: 5 | 10, focusTag?: ConceptTag) {
    const queue = generateMCQSprintQueue(mcqs, storageState, size, focusTag);
    const first = startQueue(
      'sprint',
      `${size}-Question MCQ Sprint`,
      queue,
      effectiveTagStats,
      focusTag
    );
    if (!first) {
      notify('No matching MCQs for sprint.', 'fail');
      return;
    }
    setActiveQuestion(first);
    setView('drill');
  }

  function handleLaunchMockInterview() {
    const queue = generateMockInterviewQueue(mcqs, challenges, storageState);
    const first = startQueue(
      'mock-interview',
      'Timed Mixed Mock Interview',
      queue,
      effectiveTagStats
    );
    if (!first) {
      notify('No mock interview questions available.', 'fail');
      return;
    }
    setActiveQuestion(first);
    setView('drill');
  }

  function handleStartDailyStep(step: DailyPlanStep) {
    if (step.questions.length === 0) return;
    if (step.questions.length === 1) {
      openSingleQuestion(step.questions[0], 'dashboard');
      return;
    }
    const first = startQueue(
      'daily-warmup',
      step.title,
      step.questions,
      effectiveTagStats,
      step.targetTag
    );
    if (first) {
      setActiveQuestion(first);
      setView('drill');
    }
  }

  function handleNavigateMCQs(tag?: ConceptTag) {
    setMcqTagFilter(tag ?? 'all');
    setView('mcqs');
  }

  function handleNavigateCodingLab(tag?: ConceptTag) {
    setCodingTagFilter(tag ?? 'all');
    setView('coding-lab');
  }

  function handleTopNavigate(target: 'dashboard' | 'mcqs' | 'coding-lab' | 'drill') {
    if (target === 'drill') {
      if (!drillSession || drillSession.isFinished) {
        handleLaunchDrill(5);
      } else {
        setView('drill');
      }
      return;
    }
    setView(target);
  }

  function handleAdvanceSession(completedId: string) {
    if (!drillSession) return;
    const isLast = drillSession.currentIndex + 1 >= drillSession.queue.length;
    if (isLast && drillSession.kind === 'baseline') {
      snapshotBaselineScores();
    }
    advanceDrill(completedId);
  }

  const currentDrillQuestion =
    view === 'drill' && drillSession && !drillSession.isFinished
      ? drillSession.queue[drillSession.currentIndex]
      : null;

  const displayedQuestion =
    view === 'drill' ? currentDrillQuestion : activeQuestion;

  function renderWorkspace() {
    if (view === 'dashboard') {
      return (
        <main className="mx-auto max-w-[1440px] space-y-5 sm:space-y-6 px-4 py-4 sm:px-6 sm:py-6">
          <ProgressiveHero
            onLaunchBaseline={handleLaunchBaseline}
            onLaunchMockInterview={handleLaunchMockInterview}
            onStartDailyStep={handleStartDailyStep}
            onNavigateMCQs={handleNavigateMCQs}
            onNavigateCodingLab={handleNavigateCodingLab}
            onOpenQuestion={(q) => openSingleQuestion(q, 'dashboard')}
            onOpenProfile={() => setProfileModalOpen(true)}
          />

          <ReadinessKPIs onDrillTag={(tag) => handleLaunchDrill(5, tag)} />

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <ConceptMasteryMatrix
                onOpenTagMCQs={(tag) => handleNavigateMCQs(tag)}
                onOpenTagCoding={(tag) => handleNavigateCodingLab(tag)}
              />
            </div>
            <div className="lg:col-span-4">
              <DrillLauncher
                onLaunchDrill={(size) => handleLaunchDrill(size)}
                onLaunchBaseline={handleLaunchBaseline}
              />
            </div>
          </div>

          <RecentAttemptsTable
            onOpenQuestion={(q) => openSingleQuestion(q, 'dashboard')}
          />
        </main>
      );
    }

    if (view === 'mcqs') {
      return (
        <MCQsView
          selectedTag={mcqTagFilter}
          onSelectTag={setMcqTagFilter}
          onStartSprint={handleLaunchSprint}
          onOpenQuestion={(q) => openSingleQuestion(q, 'mcqs')}
        />
      );
    }

    if (view === 'coding-lab') {
      return (
        <CodingLabView
          selectedTag={codingTagFilter}
          onSelectTag={setCodingTagFilter}
          onOpenChallenge={(c: CodingChallenge) =>
            openSingleQuestion(c, 'coding-lab')
          }
        />
      );
    }

    if (view === 'drill' && drillSession?.isFinished) {
      return (
        <DrillSummary
          session={drillSession}
          onReturnDashboard={() => {
            clearDrill();
            setView('dashboard');
          }}
          onNewDrill={(size) => handleLaunchDrill(size)}
        />
      );
    }

    if (displayedQuestion?.type === 'mcq') {
      const isDrill = view === 'drill' && drillSession;
      const mcqPool =
        mcqTagFilter === 'all'
          ? mcqs
          : mcqs.filter((m) => m.tags.includes(mcqTagFilter));
      const bankIdx = mcqPool.findIndex((q) => q.id === displayedQuestion.id);
      const hasBankNext =
        !isDrill && bankIdx >= 0 && bankIdx + 1 < mcqPool.length;

      return (
        <MCQArena
          question={displayedQuestion}
          progressLabel={
            isDrill
              ? `${drillSession.title} · ${drillSession.currentIndex + 1} of ${drillSession.queue.length}`
              : undefined
          }
          backLabel={
            isDrill
              ? 'Back to Dashboard'
              : returnView === 'mcqs'
                ? 'Back to MCQs'
                : 'Back'
          }
          hasNext={Boolean(isDrill || hasBankNext)}
          onBack={() => {
            if (isDrill) {
              clearDrill();
              setView('dashboard');
            } else {
              setView(returnView);
            }
          }}
          onNext={() => {
            if (isDrill) {
              handleAdvanceSession(displayedQuestion.id);
            } else if (hasBankNext) {
              openSingleQuestion(mcqPool[bankIdx + 1], 'mcqs');
            }
          }}
          onOpenFollowUp={(q) => openSingleQuestion(q, returnView)}
        />
      );
    }

    if (displayedQuestion?.type === 'coding') {
      const isDrill = view === 'drill' && drillSession;
      return (
        <Suspense
          fallback={
            <div className="flex h-[calc(100dvh-56px)] items-center justify-center bg-neutral-950 text-xs text-neutral-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-red-500" strokeWidth={1.5} />
              Loading Sandpack IDE Workspace...
            </div>
          }
        >
          <CodingWorkspace
            key={displayedQuestion.id}
            challenge={displayedQuestion}
            progressLabel={
              isDrill
                ? `${drillSession.title} · ${drillSession.currentIndex + 1} / ${drillSession.queue.length}`
                : undefined
            }
            hasNext={Boolean(isDrill)}
            onBack={() => {
              if (isDrill) {
                clearDrill();
                setView('dashboard');
              } else {
                setView(returnView);
              }
            }}
            onNext={() => {
              if (isDrill) {
                handleAdvanceSession(displayedQuestion.id);
              }
            }}
            onOpenFollowUp={(q) => openSingleQuestion(q, returnView)}
            onNotify={notify}
          />
        </Suspense>
      );
    }

    return null;
  }

  const isCodingWorkspaceActive = displayedQuestion?.type === 'coding';

  return (
    <div
      className={`min-h-screen bg-neutral-950 text-neutral-50 ${
        isCodingWorkspaceActive ? '' : 'pb-20 md:pb-0'
      }`}
    >
      <TopNav
        activeView={view}
        onNavigate={handleTopNavigate}
        onOpenSync={() => setSyncModalOpen(true)}
        onOpenProfile={() => setProfileModalOpen(true)}
        onNotify={notify}
      />

      {renderWorkspace()}

      {!isCodingWorkspaceActive && (
        <MobileBottomNav activeView={view} onNavigate={handleTopNavigate} />
      )}

      <SyncBankModal open={syncModalOpen} onOpenChange={setSyncModalOpen} />
      <PrepProfileModal
        open={profileModalOpen}
        onOpenChange={setProfileModalOpen}
        onSaved={() => notify('Prep profile updated.', 'pass')}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 left-4 right-4 sm:left-auto sm:right-4 md:bottom-4 z-50 rounded-lg border px-4 py-2.5 text-xs font-medium transition-[transform,opacity] duration-200 ease-bench ${
            toast.tone === 'pass'
              ? 'border-emerald-500/30 bg-neutral-900 text-emerald-400'
              : toast.tone === 'fail'
                ? 'border-rose-500/30 bg-neutral-900 text-rose-400'
                : 'border-neutral-800 bg-neutral-900 text-neutral-100'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <ForgeAppContent />
    </AppStateProvider>
  );
}
