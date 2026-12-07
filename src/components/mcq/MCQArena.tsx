import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Clock, Send } from 'lucide-react';
import { CodeSnippetCard } from '@/components/mcq/CodeSnippetCard';
import { OptionList } from '@/components/mcq/OptionList';
import { SolutionDrawer } from '@/components/study/SolutionDrawer';
import { FormattedInlineText } from '@/components/ui/FormattedInlineText';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { TAXONOMY_MAP } from '@/data/taxonomy';
import { computeMCQAttemptScore } from '@/engine/telemetry';
import { useAppState } from '@/hooks/useAppState';
import {
  formatDifficultyLabel,
  formatDurationClock,
  getDifficultyTone,
} from '@/lib/format';
import type { MCQItem, QuestionItem } from '@/types/schema';

interface MCQArenaProps {
  question: MCQItem;
  progressLabel?: string;
  backLabel?: string;
  hasNext?: boolean;
  onBack: () => void;
  onNext: () => void;
  onOpenFollowUp: (question: QuestionItem) => void;
}

export function MCQArena({
  question,
  progressLabel,
  backLabel = 'Back',
  hasNext = false,
  onBack,
  onNext,
  onOpenFollowUp,
}: MCQArenaProps) {
  const { storageState, recordAttempt, toggleBookmark } = useAppState();
  const [selectedIndex, setSelectedIndex] = useState<0 | 1 | 2 | 3 | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [wasAssisted, setWasAssisted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    setSelectedIndex(null);
    setIsSubmitted(false);
    setWasAssisted(false);
    setElapsedSeconds(0);
  }, [question.id]);

  useEffect(() => {
    if (isSubmitted) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSubmitted, question.id]);

  const handleSubmit = useCallback(() => {
    if (isSubmitted || selectedIndex === null) return;
    const passed = selectedIndex === question.correctIndex;
    const scoreRatio = computeMCQAttemptScore(
      passed,
      elapsedSeconds,
      question.targetSeconds
    );
    recordAttempt({
      questionId: question.id,
      questionType: 'mcq',
      tags: question.tags,
      timestamp: Date.now(),
      durationSeconds: elapsedSeconds,
      passed,
      scoreRatio,
      usedSolutionReveal: false,
    });
    setIsSubmitted(true);
  }, [elapsedSeconds, isSubmitted, question, recordAttempt, selectedIndex]);

  const handleRevealSolution = useCallback(() => {
    if (isSubmitted) return;
    setWasAssisted(true);
    setIsSubmitted(true);
    recordAttempt({
      questionId: question.id,
      questionType: 'mcq',
      tags: question.tags,
      timestamp: Date.now(),
      durationSeconds: elapsedSeconds,
      passed: false,
      scoreRatio: 0,
      usedSolutionReveal: true,
    });
  }, [elapsedSeconds, isSubmitted, question, recordAttempt]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (!isSubmitted && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        setSelectedIndex((Number(e.key) - 1) as 0 | 1 | 2 | 3);
      } else if (!isSubmitted && e.key === 'Enter' && selectedIndex !== null) {
        e.preventDefault();
        handleSubmit();
      } else if (isSubmitted && e.key.toLowerCase() === 'n' && hasNext) {
        e.preventDefault();
        onNext();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSubmit, hasNext, isSubmitted, onNext, selectedIndex]);

  const remaining = Math.max(0, question.targetSeconds - elapsedSeconds);
  const isWarning = remaining <= 15 && remaining > 0;
  const isOvertime = elapsedSeconds > question.targetSeconds;
  const isBookmarked = storageState.bookmarkedIds.includes(question.id);

  return (
    <div className="mx-auto max-w-[780px] px-4 py-4 sm:px-6 sm:py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-2 text-xs font-medium text-neutral-400 transition-colors duration-150 hover:text-neutral-100 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          {backLabel}
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {progressLabel && (
            <span className="font-mono text-xs text-neutral-400 tabular-nums">
              {progressLabel}
            </span>
          )}

          <Badge
            tone={isOvertime ? 'fail' : isWarning ? 'signal' : 'neutral'}
            className="px-2.5 py-1 font-mono tabular-nums"
          >
            <Clock className="h-4 w-4" strokeWidth={1.5} />
            {isOvertime
              ? `+${formatDurationClock(elapsedSeconds - question.targetSeconds)}`
              : formatDurationClock(remaining)}
          </Badge>

          <button
            type="button"
            onClick={() => toggleBookmark(question.id)}
            aria-label="Toggle bookmark"
            className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 text-neutral-500 transition-colors duration-150 hover:text-amber-400 cursor-pointer"
          >
            <Bookmark
              className={`h-4 w-4 ${
                isBookmarked ? 'fill-amber-400 text-amber-400' : ''
              }`}
              strokeWidth={1.5}
            />
          </button>
        </div>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={getDifficultyTone(question.difficulty)}>
              {formatDifficultyLabel(question.difficulty)}
            </Badge>
            {question.tags.map((tag) => (
              <Badge key={tag} tone="neutral">
                {TAXONOMY_MAP[tag]?.label ?? tag}
              </Badge>
            ))}
          </div>
          {question.sourceRepo && (
            <span className="font-mono text-xs text-neutral-500">
              {question.sourceRepo}
            </span>
          )}
        </div>

        <h1 className="text-base font-medium text-neutral-50">
          <FormattedInlineText text={question.title} />
        </h1>

        {question.promptMarkdown !== question.title && (
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-neutral-400">
            <FormattedInlineText text={question.promptMarkdown} />
          </p>
        )}

        {question.codeSnippet && (
          <div className="mt-3">
            <CodeSnippetCard
              code={question.codeSnippet.code}
              language={question.codeSnippet.language}
            />
          </div>
        )}

        <div className="mt-4">
          <OptionList
            options={question.options}
            selectedIndex={selectedIndex}
            correctIndex={question.correctIndex}
            isSubmitted={isSubmitted}
            onSelect={(idx) => setSelectedIndex(idx)}
          />
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-neutral-800 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="hidden sm:flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            <span>Shortcuts:</span>
            <kbd className="rounded border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 font-mono text-xs text-neutral-400">
              1–4
            </kbd>
            <span>select</span>
            <kbd className="rounded border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 font-mono text-xs text-neutral-400">
              Enter
            </kbd>
            <span>submit</span>
            {hasNext && (
              <>
                <kbd className="rounded border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 font-mono text-xs text-neutral-400">
                  N
                </kbd>
                <span>next</span>
              </>
            )}
          </div>

          <div className="flex w-full sm:w-auto items-center justify-end gap-2">
            {!isSubmitted ? (
              <Button
                variant="primary"
                size="md"
                disabled={selectedIndex === null}
                onClick={handleSubmit}
                className="w-full sm:w-auto"
              >
                <Send className="h-4 w-4" strokeWidth={1.5} />
                Submit Answer
              </Button>
            ) : (
              hasNext && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={onNext}
                  className="w-full sm:w-auto"
                >
                  Next Question
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              )
            )}
          </div>
        </div>
      </Card>

      <div className="mt-4">
        <SolutionDrawer
          question={question}
          isUnlocked={isSubmitted}
          wasAssisted={wasAssisted}
          onRevealSolution={handleRevealSolution}
          onOpenFollowUp={onOpenFollowUp}
        />
      </div>
    </div>
  );
}
