import { SandpackConsole, SandpackPreview, SandpackTests } from '@codesandbox/sandpack-react';
import { CheckCircle2, Eye, FlaskConical, TerminalSquare, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import type { TestCaseResult, TestExecutionResult } from '@/types/schema';

export type ExecutionTab = 'tests' | 'preview' | 'console';

interface SandpackTestEntry {
  name: string;
  blocks: string[];
  status: 'idle' | 'running' | 'pass' | 'fail';
  errors: Array<{ message?: string }>;
}

interface SandpackDescribeEntry {
  name: string;
  tests: Record<string, SandpackTestEntry>;
  describes: Record<string, SandpackDescribeEntry>;
}

interface SandpackSpecEntry extends SandpackDescribeEntry {
  error?: { message?: string };
}

function collectTestsFromDescribe(
  describe: SandpackDescribeEntry,
  out: TestCaseResult[]
): void {
  for (const test of Object.values(describe.tests ?? {})) {
    if (test.status === 'pass' || test.status === 'fail') {
      out.push({
        name: [...(test.blocks ?? []), test.name].filter(Boolean).join(' > '),
        status: test.status,
        error: test.errors?.[0]?.message,
      });
    }
  }
  for (const child of Object.values(describe.describes ?? {})) {
    collectTestsFromDescribe(child, out);
  }
}

export function extractTestExecutionResult(
  specs: Record<string, SandpackSpecEntry>
): TestExecutionResult {
  const testCases: TestCaseResult[] = [];
  const specErrors: string[] = [];

  for (const spec of Object.values(specs ?? {})) {
    if (spec.error) {
      specErrors.push(spec.error.message || `Error in ${spec.name}`);
    }
    collectTestsFromDescribe(spec, testCases);
  }

  const failedTestNames = [
    ...testCases.filter((t) => t.status === 'fail').map((t) => t.name),
    ...specErrors,
  ];
  const passedCount = testCases.filter((t) => t.status === 'pass').length;
  const totalCount =
    testCases.length > 0 ? testCases.length : specErrors.length > 0 ? 1 : 0;

  return {
    passedCount,
    totalCount,
    failedTestNames,
    testCases,
  };
}

interface TestResultsPaneProps {
  activeTab: ExecutionTab;
  onTabChange: (tab: ExecutionTab) => void;
  showPreviewTab: boolean;
  lastResult: TestExecutionResult | null;
  onTestsComplete: (result: TestExecutionResult) => void;
}

export function TestResultsPane({
  activeTab,
  onTabChange,
  showPreviewTab,
  lastResult,
  onTestsComplete,
}: TestResultsPaneProps) {
  const allPassed =
    lastResult !== null &&
    lastResult.totalCount > 0 &&
    lastResult.passedCount === lastResult.totalCount &&
    lastResult.failedTestNames.length === 0;

  return (
    <div className="flex h-full flex-col bg-neutral-900">
      <div className="flex min-h-[44px] sm:h-10 shrink-0 items-center justify-between gap-2 overflow-x-auto no-scrollbar border-b border-neutral-800 bg-neutral-950 px-3">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onTabChange('tests')}
            className={cn(
              'inline-flex h-8 sm:h-7 shrink-0 whitespace-nowrap items-center gap-1.5 sm:gap-2 rounded-md px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
              activeTab === 'tests'
                ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                : 'text-neutral-400 hover:text-neutral-100 border border-transparent'
            )}
          >
            <FlaskConical className="h-4 w-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">Test Suites</span>
            <span className="sm:hidden">Tests</span>
          </button>

          {showPreviewTab && (
            <button
              type="button"
              onClick={() => onTabChange('preview')}
              className={cn(
                'inline-flex h-8 sm:h-7 shrink-0 whitespace-nowrap items-center gap-1.5 sm:gap-2 rounded-md px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
                activeTab === 'preview'
                  ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                  : 'text-neutral-400 hover:text-neutral-100 border border-transparent'
              )}
            >
              <Eye className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Live Preview</span>
              <span className="sm:hidden">Preview</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onTabChange('console')}
            className={cn(
              'inline-flex h-8 sm:h-7 shrink-0 whitespace-nowrap items-center gap-1.5 sm:gap-2 rounded-md px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
              activeTab === 'console'
                ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                : 'text-neutral-400 hover:text-neutral-100 border border-transparent'
            )}
          >
            <TerminalSquare className="h-4 w-4" strokeWidth={1.5} />
            Console
          </button>
        </div>

        {lastResult && lastResult.totalCount > 0 && (
          <Badge
            tone={allPassed ? 'pass' : 'fail'}
            className="shrink-0 whitespace-nowrap font-mono tabular-nums"
          >
            {allPassed ? (
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <XCircle className="h-4 w-4" strokeWidth={1.5} />
            )}
            <span>
              {lastResult.passedCount}/{lastResult.totalCount}
            </span>
            <span className="hidden sm:inline">Passing</span>
          </Badge>
        )}
      </div>

      <div className="relative min-h-0 flex-1 overflow-auto">
        <div className={cn('h-full', activeTab !== 'tests' && 'hidden')}>
          <SandpackTests
            style={{ height: '100%' }}
            showWatchButton={false}
            onComplete={(specs) => {
              onTestsComplete(
                extractTestExecutionResult(
                  specs as unknown as Record<string, SandpackSpecEntry>
                )
              );
            }}
          />
        </div>

        {showPreviewTab && (
          <div className={cn('h-full', activeTab !== 'preview' && 'hidden')}>
            <SandpackPreview
              style={{ height: '100%' }}
              showOpenInCodeSandbox={false}
              showRefreshButton
            />
          </div>
        )}

        <div className={cn('h-full', activeTab !== 'console' && 'hidden')}>
          <SandpackConsole style={{ height: '100%' }} />
        </div>
      </div>
    </div>
  );
}
