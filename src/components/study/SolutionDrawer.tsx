import { useState } from 'react';
import { ArrowRight, BookOpen, Check, Copy, Eye, Lock, RotateCcw } from 'lucide-react';
import { CodeSnippetCard } from '@/components/mcq/CodeSnippetCard';
import { StudyResourceCard } from '@/components/study/StudyResourceCard';
import { FormattedInlineText } from '@/components/ui/FormattedInlineText';
import {
  Badge,
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/primitives';
import { TAXONOMY_MAP } from '@/data/taxonomy';
import { useAppState } from '@/hooks/useAppState';
import type { ConceptTag, QuestionItem } from '@/types/schema';

interface SolutionDrawerProps {
  question: QuestionItem;
  isUnlocked: boolean;
  wasAssisted: boolean;
  onRevealSolution: () => void;
  onLoadReferenceIntoEditor?: (files: Record<string, string>) => void;
  onOpenFollowUp: (question: QuestionItem) => void;
}

export function SolutionDrawer({
  question,
  isUnlocked,
  wasAssisted,
  onRevealSolution,
  onLoadReferenceIntoEditor,
  onOpenFollowUp,
}: SolutionDrawerProps) {
  const { allQuestions } = useAppState();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const followUps = allQuestions
    .filter(
      (q) =>
        q.id !== question.id &&
        q.tags.some((t: ConceptTag) => question.tags.includes(t))
    )
    .slice(0, 3);

  async function handleCopy(key: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard blocked
    }
  }

  if (!isUnlocked) {
    return (
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 text-center">
        <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-950 text-neutral-500">
          <Lock className="h-4 w-4" strokeWidth={1.5} />
        </div>
        <h3 className="mt-3 text-sm font-medium text-neutral-100">
          Editorial &amp; Study Materials Locked
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-neutral-400">
          {question.type === 'mcq'
            ? 'Submit your answer to view the explanation, key gotchas, and targeted study links.'
            : 'Pass 100% of unit tests to open the editorial without an assisted telemetry penalty.'}
        </p>
        <div className="mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={onRevealSolution}
            className="w-full sm:w-auto"
          >
            <Eye className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
            Reveal Solution (Counts as Assisted)
          </Button>
        </div>
      </div>
    );
  }

  const defaultTab = question.type === 'coding' ? 'reference' : 'pitfalls';

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 bg-neutral-950 px-4 py-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
          <span className="text-xs font-medium text-neutral-100">
            Editorial &amp; Study Drawer
          </span>
        </div>
        {wasAssisted && (
          <Badge tone="signal">Assisted reveal (50% coding weight)</Badge>
        )}
      </div>

      <Tabs defaultValue={defaultTab}>
        <TabsList>
          {question.type === 'coding' && (
            <TabsTrigger value="reference">Reference Solution</TabsTrigger>
          )}
          <TabsTrigger value="pitfalls">
            {question.type === 'coding' ? 'Pitfalls & Complexity' : 'Explanation & Gotcha'}
          </TabsTrigger>
          <TabsTrigger value="study">Targeted Study Materials</TabsTrigger>
        </TabsList>

        {question.type === 'coding' && (
          <TabsContent value="reference" className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-neutral-400">
                Canonical reference implementation
              </span>
              {onLoadReferenceIntoEditor && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onLoadReferenceIntoEditor(question.solutionFiles)}
                >
                  <RotateCcw className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
                  Load Reference into Editor
                </Button>
              )}
            </div>

            {Object.entries(question.solutionFiles).map(([filePath, code]) => (
              <div key={filePath} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-neutral-400">{filePath}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(filePath, code)}
                  >
                    {copiedKey === filePath ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-500" strokeWidth={1.5} />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <CodeSnippetCard
                  code={code}
                  language={filePath.endsWith('.css') ? 'css' : 'jsx'}
                  label={filePath}
                />
              </div>
            ))}
          </TabsContent>
        )}

        <TabsContent value="pitfalls" className="space-y-4 p-4 sm:p-5">
          <div className="space-y-2 text-sm leading-relaxed text-neutral-300 whitespace-pre-wrap">
            <FormattedInlineText text={question.explanationMarkdown} />
          </div>

          {question.type === 'coding' && question.complexityNotes && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="text-xs font-medium text-amber-400">
                Complexity &amp; edge cases
              </div>
              <p className="mt-1 text-xs leading-5 text-neutral-200">
                <FormattedInlineText text={question.complexityNotes} />
              </p>
            </div>
          )}

          {question.type === 'mcq' && (
            <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
              <div className="text-xs font-medium text-neutral-400">
                Concepts tested
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {question.tags.map((tag) => (
                  <Badge key={tag} tone="neutral">
                    {TAXONOMY_MAP[tag]?.label ?? tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="study" className="space-y-4 p-4 sm:p-5">
          <div className="space-y-2">
            <div className="text-xs font-medium text-neutral-400">
              Official documentation
            </div>
            {question.studyResources.length > 0 ? (
              <div className="grid grid-cols-1 gap-2">
                {question.studyResources.map((res) => (
                  <StudyResourceCard key={res.url} resource={res} />
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-500">
                No external links attached to this item.
              </p>
            )}
          </div>

          {followUps.length > 0 && (
            <div className="space-y-2 border-t border-neutral-800 pt-4">
              <div className="text-xs font-medium text-neutral-400">
                Related follow-up questions
              </div>
              <div className="space-y-2">
                {followUps.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onOpenFollowUp(f)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-left text-xs text-neutral-100 transition-colors duration-150 hover:border-neutral-700 hover:text-red-400 cursor-pointer"
                  >
                    <span className="truncate font-medium">{f.title}</span>
                    <span className="inline-flex shrink-0 items-center gap-2 font-mono text-xs text-neutral-500">
                      <span>{f.type === 'mcq' ? 'MCQ' : 'Coding'}</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
