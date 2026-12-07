import { ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { ALL_CONCEPT_TAGS } from '@/data/taxonomy';
import { useAppState } from '@/hooks/useAppState';
import { getMasteryTextClass } from '@/lib/format';
import type { ConceptTag } from '@/types/schema';

interface ReadinessKPIsProps {
  onDrillTag: (tag: ConceptTag) => void;
}

export function ReadinessKPIs({ onDrillTag }: ReadinessKPIsProps) {
  const {
    calibratedReadiness,
    readinessDelta,
    totalAttempts,
    effectiveTagStats,
    mcqs,
    challenges,
    storageState,
  } = useAppState();

  const assessedSortedByWeakness = ALL_CONCEPT_TAGS.filter(
    (tag) => effectiveTagStats[tag].attemptsCount > 0
  )
    .map((tag) => effectiveTagStats[tag])
    .sort((a, b) => a.masteryScore - b.masteryScore);

  const weakestAssessed = assessedSortedByWeakness[0] ?? null;

  const untestedCount = ALL_CONCEPT_TAGS.filter(
    (tag) => effectiveTagStats[tag].attemptsCount === 0
  ).length;

  const passedIds = new Set(
    storageState.attempts
      .filter((a) => a.passed && !a.usedSolutionReveal)
      .map((a) => a.questionId)
  );
  const solvedMcqs = mcqs.filter((m) => passedIds.has(m.id)).length;
  const solvedCoding = challenges.filter((c) => passedIds.has(c.id)).length;
  const totalSolved = solvedMcqs + solvedCoding;
  const totalBank = mcqs.length + challenges.length;

  const deltaLabel =
    totalAttempts === 0
      ? 'Complete baseline to unlock'
      : readinessDelta > 0
        ? `+${readinessDelta}% vs prior 5 attempts`
        : readinessDelta < 0
          ? `${readinessDelta}% vs prior 5 attempts`
          : '0% change vs prior 5 attempts';

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Card className="flex flex-col justify-between p-3.5 sm:p-5">
        <span className="text-xs text-neutral-400">Overall readiness</span>
        <div
          className={`mt-2.5 sm:mt-3 font-mono text-2xl sm:text-[28px] leading-none font-medium tabular-nums ${
            calibratedReadiness === null
              ? 'text-neutral-500'
              : getMasteryTextClass(calibratedReadiness)
          }`}
        >
          {calibratedReadiness === null ? '—' : `${calibratedReadiness}%`}
        </div>
        <div className="mt-2.5 sm:mt-3 text-xs leading-4 text-neutral-500 tabular-nums">
          {deltaLabel}
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-neutral-400">Weakest concept</span>
          {weakestAssessed && (
            <button
              type="button"
              onClick={() => onDrillTag(weakestAssessed.tag)}
              className="inline-flex min-h-[28px] items-center gap-1 text-xs font-medium text-red-400 transition-colors duration-150 hover:text-red-300 cursor-pointer"
            >
              Drill
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
        {weakestAssessed ? (
          <>
            <div
              className={`mt-2.5 sm:mt-3 font-mono text-2xl sm:text-[28px] leading-none font-medium tabular-nums ${getMasteryTextClass(
                weakestAssessed.masteryScore
              )}`}
            >
              {weakestAssessed.masteryScore}%
            </div>
            <div className="mt-2.5 sm:mt-3 truncate text-xs leading-4 text-neutral-100">
              {weakestAssessed.label}
            </div>
          </>
        ) : (
          <>
            <div className="mt-2.5 sm:mt-3 font-mono text-2xl sm:text-[28px] leading-none font-medium text-neutral-500">
              Pending
            </div>
            <div className="mt-2.5 sm:mt-3 text-xs leading-4 text-neutral-500">
              No attempts recorded yet
            </div>
          </>
        )}
      </Card>

      <Card className="flex flex-col justify-between p-3.5 sm:p-5">
        <span className="text-xs text-neutral-400">Clean solves</span>
        <div className="mt-2.5 sm:mt-3 font-mono text-2xl sm:text-[28px] leading-none font-medium text-neutral-50 tabular-nums">
          {totalSolved}
          <span className="text-sm sm:text-base text-neutral-500"> / {totalBank}</span>
        </div>
        <div className="mt-2.5 sm:mt-3 font-mono text-xs leading-4 text-neutral-500 tabular-nums">
          {solvedMcqs} MCQs · {solvedCoding} Coding
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-3.5 sm:p-5">
        <span className="text-xs text-neutral-400">Unassessed pillars</span>
        <div className="mt-2.5 sm:mt-3 font-mono text-2xl sm:text-[28px] leading-none font-medium text-neutral-50 tabular-nums">
          {untestedCount}
        </div>
        <div className="mt-2.5 sm:mt-3 text-xs leading-4 text-neutral-500 tabular-nums">
          of {ALL_CONCEPT_TAGS.length} concepts with 0 attempts
        </div>
      </Card>
    </div>
  );
}
