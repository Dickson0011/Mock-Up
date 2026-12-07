import { useEffect } from 'react';
import { SandpackCodeEditor, useSandpack } from '@codesandbox/sandpack-react';
import { Eye, Lock, Play, RotateCcw, Send } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import type { CodingChallenge } from '@/types/schema';

interface SandpackRunnerProps {
  challenge: CodingChallenge;
  pendingReferenceLoad: Record<string, string> | null;
  onReferenceLoaded: () => void;
  onRevealSolution: () => void;
  onRunTestsRequested: () => void;
  onSubmitSolution: (currentFiles: Record<string, string>) => void;
}

export function SandpackRunner({
  challenge,
  pendingReferenceLoad,
  onReferenceLoaded,
  onRevealSolution,
  onRunTestsRequested,
  onSubmitSolution,
}: SandpackRunnerProps) {
  const { sandpack, dispatch } = useSandpack();

  useEffect(() => {
    if (!pendingReferenceLoad) return;
    for (const [path, code] of Object.entries(pendingReferenceLoad)) {
      sandpack.updateFile(path, code);
    }
    const firstEditable = Object.keys(pendingReferenceLoad)[0];
    if (firstEditable) {
      sandpack.setActiveFile(firstEditable);
    }
    onReferenceLoaded();
  }, [onReferenceLoaded, pendingReferenceLoad, sandpack]);

  const visibleFilePaths = Object.entries(sandpack.files)
    .filter(([, meta]) => !meta.hidden)
    .map(([path]) => path);

  function extractEditableFiles(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const path of Object.keys(challenge.starterFiles)) {
      const fileEntry = sandpack.files[path];
      if (fileEntry) {
        out[path] = fileEntry.code;
      }
    }
    return out;
  }

  function handleResetCode() {
    for (const [path, code] of Object.entries(challenge.starterFiles)) {
      sandpack.updateFile(path, code);
    }
    const firstStarter = Object.keys(challenge.starterFiles)[0];
    if (firstStarter) {
      sandpack.setActiveFile(firstStarter);
    }
  }

  function handleRunTests() {
    onRunTestsRequested();
    dispatch({ type: 'run-all-tests' });
  }

  function handleSubmit() {
    onRunTestsRequested();
    dispatch({ type: 'run-all-tests' });
    onSubmitSolution(extractEditableFiles());
  }

  return (
    <div className="flex h-full flex-col bg-neutral-950">
      <div className="flex min-h-[44px] sm:h-10 shrink-0 items-center gap-1 overflow-x-auto no-scrollbar border-b border-neutral-800 bg-neutral-900 px-3">
        {visibleFilePaths.map((path) => {
          const isActive = sandpack.activeFile === path;
          const isReadOnly = path === challenge.testFile.path;
          return (
            <button
              key={path}
              type="button"
              onClick={() => sandpack.setActiveFile(path)}
              className={cn(
                'inline-flex h-8 sm:h-7 shrink-0 whitespace-nowrap items-center gap-2 rounded-md px-2.5 font-mono text-xs transition-colors duration-150 cursor-pointer',
                isActive
                  ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                  : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 border border-transparent'
              )}
            >
              <span>{path}</span>
              {isReadOnly && (
                <span className="inline-flex items-center gap-1 rounded bg-neutral-950 px-1.5 py-0.5 text-xs text-neutral-500">
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Read-only</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        <SandpackCodeEditor
          showTabs={false}
          showLineNumbers
          showInlineErrors
          wrapContent
          style={{ height: '100%' }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 bg-neutral-900 px-3 py-2 sm:h-11 sm:py-0 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button variant="ghost" size="sm" onClick={handleResetCode} className="px-2 sm:px-3">
            <RotateCcw className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
            <span className="hidden sm:inline">Reset Code</span>
            <span className="sm:hidden">Reset</span>
          </Button>
          <Button variant="outline" size="sm" onClick={onRevealSolution} className="px-2 sm:px-3">
            <Eye className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
            <span className="hidden sm:inline">Reveal Solution</span>
            <span className="sm:hidden">Solution</span>
          </Button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button variant="secondary" size="sm" onClick={handleRunTests} className="px-2.5 sm:px-3">
            <Play className="h-4 w-4 text-neutral-300" strokeWidth={1.5} />
            <span className="hidden sm:inline">Run Tests</span>
            <span className="sm:hidden">Run</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmit} className="px-2.5 sm:px-3">
            <Send className="h-4 w-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">Submit Solution</span>
            <span className="sm:hidden">Submit</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
