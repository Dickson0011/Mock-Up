import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  ListChecks,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { TAXONOMY_MAP } from '@/data/taxonomy';
import { getQuestionStatus } from '@/engine/telemetry';
import { useAppState } from '@/hooks/useAppState';
import { formatDifficultyLabel, getDifficultyTone } from '@/lib/format';
import type { QuestionItem } from '@/types/schema';

interface QuestionTableProps {
  questions: QuestionItem[];
  onOpenQuestion: (question: QuestionItem) => void;
}

const PAGE_SIZE = 50;

export function QuestionTable({ questions, onOpenQuestion }: QuestionTableProps) {
  const { storageState, toggleBookmark } = useAppState();
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));
  useEffect(() => {
    setPage(1);
  }, [questions.length]);

  const startIdx = (page - 1) * PAGE_SIZE;
  const visibleQuestions = questions.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <Card className="overflow-hidden">
      {questions.length === 0 ? (
        <div className="px-4 py-12 sm:px-5 text-center text-xs text-neutral-500">
          No questions match the active filters. Clear filters or sync additional GitHub sources.
        </div>
      ) : (
        <>
          <div className="divide-y divide-neutral-800/80 md:hidden">
            {visibleQuestions.map((q) => {
              const status = getQuestionStatus(q.id, storageState.attempts);
              const isBookmarked = storageState.bookmarkedIds.includes(q.id);
              const estTime =
                q.type === 'mcq'
                  ? `${Math.ceil(q.targetSeconds / 60)}m`
                  : `${q.targetMinutes}m`;

              return (
                <div key={`${q.id}-card`} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <div className="mt-0.5 shrink-0">
                        {status === 'mastered' ? (
                          <CheckCircle2
                            className="h-4 w-4 text-emerald-500"
                            strokeWidth={1.5}
                            aria-label="Mastered"
                          />
                        ) : status === 'needs-review' ? (
                          <AlertCircle
                            className="h-4 w-4 text-amber-500"
                            strokeWidth={1.5}
                            aria-label="Needs Review"
                          />
                        ) : (
                          <Circle
                            className="h-4 w-4 text-neutral-600"
                            strokeWidth={1.5}
                            aria-label="Unsolved"
                          />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenQuestion(q)}
                        className="text-left text-sm font-medium leading-snug text-neutral-100 transition-colors duration-150 hover:text-red-400 cursor-pointer"
                      >
                        {q.title}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleBookmark(q.id)}
                      aria-label={
                        isBookmarked ? 'Remove bookmark' : 'Bookmark question'
                      }
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-neutral-500 transition-colors duration-150 hover:bg-neutral-800 hover:text-amber-400 cursor-pointer"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          isBookmarked ? 'fill-amber-400 text-amber-400' : ''
                        }`}
                        strokeWidth={1.5}
                      />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={getDifficultyTone(q.difficulty)}>
                      {formatDifficultyLabel(q.difficulty)}
                    </Badge>
                    {q.tags.map((tag) => (
                      <Badge key={tag} tone="neutral">
                        {TAXONOMY_MAP[tag]?.shortLabel ?? tag}
                      </Badge>
                    ))}
                    <span className="ml-auto font-mono text-xs text-neutral-400 tabular-nums">
                      {q.type === 'mcq'
                        ? 'MCQ'
                        : q.subtype === 'js-utility'
                          ? 'JS Utility'
                          : 'UI Build'}{' '}
                      · {estTime}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="min-w-0 flex-1">
                      {q.sourceRepo && (
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <span className="truncate font-mono">{q.sourceRepo}</span>
                          {q.isSynced && (
                            <span className="font-mono text-xs text-red-400">
                              Synced
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <Button
                      variant={status === 'mastered' ? 'outline' : 'secondary'}
                      size="sm"
                      className="shrink-0"
                      onClick={() => onOpenQuestion(q)}
                    >
                      {status === 'mastered' ? 'Review' : 'Solve'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-800 bg-neutral-950 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="w-12 px-4 py-3 text-center font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Question</th>
                  <th className="px-3 py-3 font-medium">Mode</th>
                  <th className="px-3 py-3 font-medium">Concepts</th>
                  <th className="px-3 py-3 font-medium">Difficulty</th>
                  <th className="px-3 py-3 font-medium">Est. time</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/80">
                {visibleQuestions.map((q) => {
                  const status = getQuestionStatus(q.id, storageState.attempts);
                  const isBookmarked = storageState.bookmarkedIds.includes(q.id);
                  const estTime =
                    q.type === 'mcq'
                      ? `${Math.ceil(q.targetSeconds / 60)}m`
                      : `${q.targetMinutes}m`;

                  return (
                    <tr
                      key={q.id}
                      className="h-12 transition-colors duration-150 hover:bg-neutral-800/40"
                    >
                      <td className="px-4 py-3 text-center">
                        {status === 'mastered' ? (
                          <CheckCircle2
                            className="mx-auto h-4 w-4 text-emerald-500"
                            strokeWidth={1.5}
                            aria-label="Mastered"
                          />
                        ) : status === 'needs-review' ? (
                          <AlertCircle
                            className="mx-auto h-4 w-4 text-amber-500"
                            strokeWidth={1.5}
                            aria-label="Needs Review"
                          />
                        ) : (
                          <Circle
                            className="mx-auto h-4 w-4 text-neutral-600"
                            strokeWidth={1.5}
                            aria-label="Unsolved"
                          />
                        )}
                      </td>

                      <td className="max-w-md px-3 py-3">
                        <button
                          type="button"
                          onClick={() => onOpenQuestion(q)}
                          className="text-left text-sm text-neutral-100 transition-colors duration-150 hover:text-red-400 cursor-pointer"
                        >
                          {q.title}
                        </button>
                        {q.sourceRepo && (
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-neutral-500">
                            <span className="truncate font-mono">{q.sourceRepo}</span>
                            {q.isSynced && (
                              <span className="font-mono text-xs text-red-400">
                                Synced
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-neutral-400">
                          {q.type === 'mcq' ? (
                            <>
                              <ListChecks className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
                              MCQ
                            </>
                          ) : (
                            <>
                              <Code2 className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
                              {q.subtype === 'js-utility' ? 'JS Utility' : 'UI Build'}
                            </>
                          )}
                        </span>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {q.tags.map((tag) => (
                            <Badge key={tag} tone="neutral">
                              {TAXONOMY_MAP[tag]?.shortLabel ?? tag}
                            </Badge>
                          ))}
                        </div>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <Badge tone={getDifficultyTone(q.difficulty)}>
                          {formatDifficultyLabel(q.difficulty)}
                        </Badge>
                      </td>

                      <td className="px-3 py-3 font-mono text-xs text-neutral-400 tabular-nums whitespace-nowrap">
                        {estTime}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleBookmark(q.id)}
                            aria-label={
                              isBookmarked ? 'Remove bookmark' : 'Bookmark question'
                            }
                            className="rounded-md p-1.5 text-neutral-500 transition-colors duration-150 hover:bg-neutral-800 hover:text-amber-400 cursor-pointer"
                          >
                            <Bookmark
                              className={`h-4 w-4 ${
                                isBookmarked ? 'fill-amber-400 text-amber-400' : ''
                              }`}
                              strokeWidth={1.5}
                            />
                          </button>
                          <Button
                            variant={status === 'mastered' ? 'outline' : 'secondary'}
                            size="sm"
                            onClick={() => onOpenQuestion(q)}
                          >
                            {status === 'mastered' ? 'Review' : 'Solve'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-neutral-800 bg-neutral-950 px-4 py-3 text-xs text-neutral-400">
              <span className="font-mono tabular-nums">
                Page {page} of {totalPages} ({questions.length} items)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex-1 sm:flex-none"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="flex-1 sm:flex-none"
                >
                  Next
                  <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
