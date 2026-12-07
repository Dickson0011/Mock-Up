import { useCallback, useEffect, useMemo, useState } from 'react';
import { SandpackProvider } from '@codesandbox/sandpack-react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Code2,
  FileText,
  FlaskConical,
  Lock,
} from 'lucide-react';
import { SolutionDrawer } from '@/components/study/SolutionDrawer';
import { FormattedInlineText } from '@/components/ui/FormattedInlineText';
import { Badge, Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/primitives';
import { SandpackRunner } from '@/components/workspace/SandpackRunner';
import { TestResultsPane, type ExecutionTab } from '@/components/workspace/TestResultsPane';
import { TAXONOMY_MAP } from '@/data/taxonomy';
import { getSavedCodeForChallenge } from '@/engine/storage';
import { computeCodingAttemptScore } from '@/engine/telemetry';
import { useAppState } from '@/hooks/useAppState';
import {
  formatDifficultyLabel,
  formatDurationClock,
  getDifficultyTone,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CodingChallenge, QuestionItem, TestExecutionResult } from '@/types/schema';

type MobileWorkspacePane = 'problem' | 'code' | 'output';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, [query]);

  return matches;
}

interface CodingWorkspaceProps {
  challenge: CodingChallenge;
  progressLabel?: string;
  hasNext?: boolean;
  onBack: () => void;
  onNext: () => void;
  onOpenFollowUp: (question: QuestionItem) => void;
  onNotify: (msg: string, tone?: 'neutral' | 'pass' | 'fail') => void;
}

export function CodingWorkspace({
  challenge,
  progressLabel,
  hasNext = false,
  onBack,
  onNext,
  onOpenFollowUp,
  onNotify,
}: CodingWorkspaceProps) {
  const { storageState, recordAttempt, toggleBookmark } = useAppState();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [leftTab, setLeftTab] = useState<'description' | 'editorial'>('description');
  const [execTab, setExecTab] = useState<ExecutionTab>('tests');
  const [mobilePane, setMobilePane] = useState<MobileWorkspacePane>('code');
  const [lastResult, setLastResult] = useState<TestExecutionResult | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [wasAssisted, setWasAssisted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [pendingReferenceLoad, setPendingReferenceLoad] = useState<Record<string, string> | null>(
    null
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [challenge.id]);

  const savedCode = useMemo(
    () => getSavedCodeForChallenge(storageState, challenge.id),
    [challenge.id, storageState]
  );

  const sandpackFiles = useMemo(() => {
    const files: Record<
      string,
      { code: string; readOnly?: boolean; hidden?: boolean; active?: boolean }
    > = {};

    const initialCode = savedCode ?? challenge.starterFiles;
    const starterKeys = Object.keys(challenge.starterFiles);
    starterKeys.forEach((path, idx) => {
      files[path] = {
        code: initialCode[path] ?? challenge.starterFiles[path],
        active: idx === 0,
      };
    });

    files[challenge.testFile.path] = {
      code: challenge.testFile.code,
      readOnly: true,
      hidden: Boolean(challenge.testFile.hidden),
    };

    return files;
  }, [challenge, savedCode]);

  const customSetup = useMemo(() => {
    if (challenge.template === 'react') {
      return {
        dependencies: {
          '@testing-library/react': '^14.2.1',
          '@testing-library/dom': '^9.3.4',
        },
      };
    }
    return undefined;
  }, [challenge.template]);

  const handleTestsComplete = useCallback((result: TestExecutionResult) => {
    setLastResult(result);
    if (
      result.totalCount > 0 &&
      result.passedCount === result.totalCount &&
      result.failedTestNames.length === 0
    ) {
      setIsUnlocked(true);
    }
  }, []);

  const handleRevealSolution = useCallback(() => {
    if (!isUnlocked) {
      setWasAssisted(true);
      setIsUnlocked(true);
    }
    setLeftTab('editorial');
    if (!isDesktop) {
      setMobilePane('problem');
    }
  }, [isDesktop, isUnlocked]);

  const handleRunTestsRequested = useCallback(() => {
    setExecTab('tests');
    if (!isDesktop) {
      setMobilePane('output');
    }
  }, [isDesktop]);

  const handleSubmitSolution = useCallback(
    (currentFiles: Record<string, string>) => {
      const passedCount = lastResult?.passedCount ?? 0;
      const totalCount = lastResult?.totalCount ?? 1;
      const allPassed =
        lastResult !== null &&
        lastResult.totalCount > 0 &&
        passedCount === totalCount &&
        lastResult.failedTestNames.length === 0;

      const scoreRatio = computeCodingAttemptScore(
        passedCount,
        totalCount,
        wasAssisted
      );

      recordAttempt({
        questionId: challenge.id,
        questionType: 'coding',
        tags: challenge.tags,
        timestamp: Date.now(),
        durationSeconds: elapsedSeconds,
        passed: allPassed,
        scoreRatio,
        usedSolutionReveal: wasAssisted,
        lastSavedCode: currentFiles,
      });

      if (allPassed) {
        setIsUnlocked(true);
        onNotify(
          wasAssisted
            ? 'Submitted (assisted). Telemetry updated.'
            : 'All tests passed. Solution submitted.',
          'pass'
        );
      } else {
        onNotify(
          lastResult
            ? `Recorded ${passedCount}/${totalCount} passing tests.`
            : 'Tests started. Submit again once suites finish.',
          'neutral'
        );
      }
    },
    [challenge, elapsedSeconds, lastResult, onNotify, recordAttempt, wasAssisted]
  );

  const isBookmarked = storageState.bookmarkedIds.includes(challenge.id);
  const allTestsPassed =
    lastResult !== null &&
    lastResult.totalCount > 0 &&
    lastResult.passedCount === lastResult.totalCount &&
    lastResult.failedTestNames.length === 0;

  const workspaceHeader = (
    <div className="flex min-h-[44px] lg:h-11 shrink-0 items-center justify-between gap-2 border-b border-neutral-800 bg-neutral-900 px-3 lg:px-4 py-1 lg:py-0">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[36px] lg:min-h-0 items-center gap-1.5 text-xs font-medium text-neutral-400 transition-colors duration-150 hover:text-neutral-100 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        Back
      </button>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {progressLabel && (
          <span className="truncate max-w-[130px] sm:max-w-none font-mono text-xs text-neutral-400 tabular-nums">
            {progressLabel}
          </span>
        )}
        <Badge tone="neutral" className="font-mono tabular-nums">
          <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.5} />
          {formatDurationClock(elapsedSeconds)}
        </Badge>
        <button
          type="button"
          onClick={() => toggleBookmark(challenge.id)}
          aria-label="Toggle bookmark"
          className="flex h-9 w-9 lg:h-8 lg:w-8 items-center justify-center rounded-md text-neutral-500 transition-colors duration-150 hover:bg-neutral-800 hover:text-amber-400 cursor-pointer"
        >
          <Bookmark
            className={`h-4 w-4 ${
              isBookmarked ? 'fill-amber-400 text-amber-400' : ''
            }`}
            strokeWidth={1.5}
          />
        </button>
        {hasNext && (
          <Button variant="primary" size="sm" onClick={onNext}>
            Next
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        )}
      </div>
    </div>
  );

  const problemEditorialTabs = (
    <Tabs
      value={leftTab}
      onValueChange={(v) => setLeftTab(v as 'description' | 'editorial')}
      className="flex min-h-0 flex-1 flex-col"
    >
      <TabsList className="shrink-0 bg-neutral-950">
        <TabsTrigger value="description">Description</TabsTrigger>
        <TabsTrigger value="editorial">
          {isUnlocked ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.5} />
          ) : (
            <Lock className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
          )}
          Editorial &amp; Study Materials
        </TabsTrigger>
      </TabsList>

      <TabsContent
        value="description"
        className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={getDifficultyTone(challenge.difficulty)}>
              {formatDifficultyLabel(challenge.difficulty)}
            </Badge>
            <span className="font-mono text-xs text-neutral-400">
              {challenge.subtype === 'js-utility' ? 'JS Utility' : 'UI Component'}
            </span>
            <span className="font-mono text-xs text-neutral-500 tabular-nums">
              ~{challenge.targetMinutes}m
            </span>
          </div>

          <h1 className="text-base font-medium text-neutral-50">
            {challenge.title}
          </h1>

          <div className="flex flex-wrap gap-1.5">
            {challenge.tags.map((tag) => (
              <Badge key={tag} tone="neutral">
                {TAXONOMY_MAP[tag]?.label ?? tag}
              </Badge>
            ))}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-neutral-400">
          <FormattedInlineText text={challenge.promptMarkdown} />
        </p>

        <div className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-950 p-4">
          <div className="text-xs font-medium text-neutral-100">
            Acceptance criteria
          </div>
          <ul className="list-disc space-y-2 pl-4 text-xs leading-5 text-neutral-400">
            {challenge.requirements.map((req, idx) => (
              <li key={idx}>
                <FormattedInlineText text={req} />
              </li>
            ))}
          </ul>
        </div>

        {challenge.sourceRepo && (
          <div className="text-xs text-neutral-500">
            Reference: <span className="font-mono">{challenge.sourceRepo}</span>
          </div>
        )}
      </TabsContent>

      <TabsContent
        value="editorial"
        className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5"
      >
        <SolutionDrawer
          question={challenge}
          isUnlocked={isUnlocked}
          wasAssisted={wasAssisted}
          onRevealSolution={handleRevealSolution}
          onLoadReferenceIntoEditor={(files) => {
            setPendingReferenceLoad(files);
            if (!isDesktop) {
              setMobilePane('code');
            }
            onNotify('Loaded reference solution into editor.', 'neutral');
          }}
          onOpenFollowUp={onOpenFollowUp}
        />
      </TabsContent>
    </Tabs>
  );

  return (
    <div className="h-[calc(100dvh-56px)] w-full overflow-hidden bg-neutral-950">
      <SandpackProvider
        template={challenge.template}
        theme="dark"
        files={sandpackFiles}
        customSetup={customSetup}
        options={{
          autorun: true,
          recompileMode: 'delayed',
          recompileDelay: 400,
        }}
        style={{ height: '100%', width: '100%' }}
      >
        {isDesktop ? (
          <Group orientation="horizontal" className="h-full w-full">
            {/* Left Pane (40%): Problem & Editorial */}
            <Panel
              defaultSize="40%"
              minSize="26%"
              className="flex h-full flex-col bg-neutral-900"
            >
              {workspaceHeader}
              {problemEditorialTabs}
            </Panel>

            <Separator className="w-1 bg-neutral-800 transition-colors duration-150 hover:bg-red-500 data-[separator=active]:bg-red-500" />

            {/* Right Pane (60%): Editor Top (60%) + Execution Bottom (40%) */}
            <Panel defaultSize="60%" minSize="35%" className="h-full">
              <Group orientation="vertical" className="h-full w-full">
                <Panel defaultSize="60%" minSize="25%" className="min-h-0">
                  <SandpackRunner
                    challenge={challenge}
                    pendingReferenceLoad={pendingReferenceLoad}
                    onReferenceLoaded={() => setPendingReferenceLoad(null)}
                    onRevealSolution={handleRevealSolution}
                    onRunTestsRequested={handleRunTestsRequested}
                    onSubmitSolution={handleSubmitSolution}
                  />
                </Panel>

                <Separator className="h-1 bg-neutral-800 transition-colors duration-150 hover:bg-red-500 data-[separator=active]:bg-red-500" />

                <Panel defaultSize="40%" minSize="20%" className="min-h-0">
                  <TestResultsPane
                    activeTab={execTab}
                    onTabChange={setExecTab}
                    showPreviewTab={challenge.subtype === 'ui-component'}
                    lastResult={lastResult}
                    onTestsComplete={handleTestsComplete}
                  />
                </Panel>
              </Group>
            </Panel>
          </Group>
        ) : (
          <div className="flex h-full w-full flex-col bg-neutral-900">
            {workspaceHeader}

            <div
              role="tablist"
              aria-label="Coding workspace panes"
              className="grid shrink-0 grid-cols-3 border-b border-neutral-800 bg-neutral-950"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === 'problem'}
                onClick={() => setMobilePane('problem')}
                className={cn(
                  'inline-flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 text-xs font-medium transition-colors duration-150 cursor-pointer',
                  mobilePane === 'problem'
                    ? 'border-red-500 bg-neutral-900/60 text-red-400'
                    : 'border-transparent text-neutral-400 hover:text-neutral-100'
                )}
              >
                <FileText className="h-4 w-4" strokeWidth={1.5} />
                Problem
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === 'code'}
                onClick={() => setMobilePane('code')}
                className={cn(
                  'inline-flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 text-xs font-medium transition-colors duration-150 cursor-pointer',
                  mobilePane === 'code'
                    ? 'border-red-500 bg-neutral-900/60 text-red-400'
                    : 'border-transparent text-neutral-400 hover:text-neutral-100'
                )}
              >
                <Code2 className="h-4 w-4" strokeWidth={1.5} />
                Code
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === 'output'}
                onClick={() => setMobilePane('output')}
                className={cn(
                  'inline-flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 text-xs font-medium transition-colors duration-150 cursor-pointer',
                  mobilePane === 'output'
                    ? 'border-red-500 bg-neutral-900/60 text-red-400'
                    : 'border-transparent text-neutral-400 hover:text-neutral-100'
                )}
              >
                <FlaskConical className="h-4 w-4" strokeWidth={1.5} />
                <span>Output</span>
                {lastResult && lastResult.totalCount > 0 && (
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums',
                      allTestsPassed
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-rose-500/15 text-rose-400'
                    )}
                  >
                    {lastResult.passedCount}/{lastResult.totalCount}
                  </span>
                )}
              </button>
            </div>

            <div
              className={cn(
                'min-h-0 flex-1 flex flex-col bg-neutral-900',
                mobilePane !== 'problem' && 'hidden'
              )}
            >
              {problemEditorialTabs}
            </div>

            <div
              className={cn(
                'min-h-0 flex-1 flex flex-col',
                mobilePane !== 'code' && 'hidden'
              )}
            >
              <SandpackRunner
                challenge={challenge}
                pendingReferenceLoad={pendingReferenceLoad}
                onReferenceLoaded={() => setPendingReferenceLoad(null)}
                onRevealSolution={handleRevealSolution}
                onRunTestsRequested={handleRunTestsRequested}
                onSubmitSolution={handleSubmitSolution}
              />
            </div>

            <div
              className={cn(
                'min-h-0 flex-1 flex flex-col',
                mobilePane !== 'output' && 'hidden'
              )}
            >
              <TestResultsPane
                activeTab={execTab}
                onTabChange={setExecTab}
                showPreviewTab={challenge.subtype === 'ui-component'}
                lastResult={lastResult}
                onTestsComplete={handleTestsComplete}
              />
            </div>
          </div>
        )}
      </SandpackProvider>
    </div>
  );
}
