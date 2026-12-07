import { RotateCcw } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { useAppState } from '@/hooks/useAppState';
import { formatDurationClock, formatRelativeTime } from '@/lib/format';
import type { QuestionItem } from '@/types/schema';

interface RecentAttemptsTableProps {
  onOpenQuestion: (question: QuestionItem) => void;
}

export function RecentAttemptsTable({ onOpenQuestion }: RecentAttemptsTableProps) {
  const { storageState, questionById } = useAppState();

  const recent = [...storageState.attempts].slice(-5).reverse();

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3.5 sm:px-5 sm:py-4">
        <h2 className="text-base font-medium text-neutral-50">
          Recent attempts
        </h2>
        <span className="font-mono text-xs text-neutral-500 tabular-nums">
          {storageState.attempts.length} logged
        </span>
      </div>

      {recent.length === 0 ? (
        <div className="px-4 py-8 sm:px-5 text-center text-xs text-neutral-500">
          No attempts recorded yet. Launch a Weakness Drill or open a question from the bank.
        </div>
      ) : (
        <>
          <div className="divide-y divide-neutral-800/80 md:hidden">
            {recent.map((attempt, idx) => {
              const question = questionById.get(attempt.questionId);
              return (
                <div
                  key={`${attempt.questionId}-${attempt.timestamp}-m-${idx}`}
                  className="flex items-start justify-between gap-3 p-4"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="line-clamp-2 text-sm font-medium text-neutral-100">
                      {question?.title ?? attempt.questionId}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {attempt.passed && !attempt.usedSolutionReveal ? (
                        <Badge tone="pass">Passed</Badge>
                      ) : attempt.usedSolutionReveal ? (
                        <Badge tone="signal">Assisted</Badge>
                      ) : (
                        <Badge tone="fail">Missed</Badge>
                      )}
                      <span className="font-mono text-neutral-400">
                        {attempt.questionType === 'mcq' ? 'MCQ' : 'Coding'}
                      </span>
                      <span className="font-mono text-neutral-400 tabular-nums">
                        {formatDurationClock(attempt.durationSeconds)}
                      </span>
                      <span className="text-neutral-500">
                        {formatRelativeTime(attempt.timestamp)}
                      </span>
                    </div>
                  </div>
                  {question && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() => onOpenQuestion(question)}
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-neutral-400" strokeWidth={1.5} />
                      Retry
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-800 bg-neutral-950 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Question</th>
                  <th className="px-4 py-3 font-medium">Mode</th>
                  <th className="px-4 py-3 font-medium">Outcome</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">When</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/80">
                {recent.map((attempt, idx) => {
                  const question = questionById.get(attempt.questionId);
                  return (
                    <tr
                      key={`${attempt.questionId}-${attempt.timestamp}-${idx}`}
                      className="h-11 transition-colors duration-150 hover:bg-neutral-800/40"
                    >
                      <td className="max-w-xs truncate px-5 py-3 text-sm text-neutral-100">
                        {question?.title ?? attempt.questionId}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-neutral-400">
                        {attempt.questionType === 'mcq' ? 'MCQ' : 'Coding'}
                      </td>
                      <td className="px-4 py-3">
                        {attempt.passed && !attempt.usedSolutionReveal ? (
                          <Badge tone="pass">Passed</Badge>
                        ) : attempt.usedSolutionReveal ? (
                          <Badge tone="signal">Assisted</Badge>
                        ) : (
                          <Badge tone="fail">Missed</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-neutral-400 tabular-nums">
                        {formatDurationClock(attempt.durationSeconds)}
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-500">
                        {formatRelativeTime(attempt.timestamp)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {question && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onOpenQuestion(question)}
                          >
                            <RotateCcw className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
                            Retry
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
