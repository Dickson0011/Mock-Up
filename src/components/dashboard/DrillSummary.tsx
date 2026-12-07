import { ArrowRight, CheckCircle2, Flame, LayoutDashboard } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { CONCEPT_TAXONOMY } from '@/data/taxonomy';
import type { DrillSession } from '@/hooks/useDrillSession';
import { useAppState } from '@/hooks/useAppState';
import { getMasteryTextClass } from '@/lib/format';

interface DrillSummaryProps {
  session: DrillSession;
  onReturnDashboard: () => void;
  onNewDrill: (size: 5 | 10) => void;
}

export function DrillSummary({
  session,
  onReturnDashboard,
  onNewDrill,
}: DrillSummaryProps) {
  const { effectiveTagStats } = useAppState();

  const touchedTags = new Set(session.queue.flatMap((q) => q.tags));
  const relevantEntries = CONCEPT_TAXONOMY.filter((t) =>
    touchedTags.has(t.tag)
  );

  const headingByKind: Record<DrillSession['kind'], string> = {
    baseline: 'Baseline Diagnostic Complete',
    drill: 'Weakness Drill Complete',
    sprint: 'MCQ Sprint Complete',
    'daily-warmup': 'Daily Warmup Complete',
    'mock-interview': 'Mixed Mock Interview Complete',
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" strokeWidth={1.5} />
            <div>
              <h1 className="text-base font-medium text-neutral-50">
                {headingByKind[session.kind]}
              </h1>
              <p className="mt-0.5 text-xs text-neutral-400 tabular-nums">
                Completed {session.completedIds.length} of {session.queue.length} questions
              </p>
            </div>
          </div>
          <span className="font-mono text-xs text-neutral-500">
            {session.kind === 'baseline' ? 'Baseline calibrated' : 'Telemetry updated'}
          </span>
        </div>

        <div className="mt-5 space-y-2">
          <div className="text-xs font-medium text-neutral-400">
            Concept mastery deltas
          </div>
          {relevantEntries.map((entry) => {
            const beforeStat = session.beforeStats[entry.tag];
            const afterStat = effectiveTagStats[entry.tag];
            const beforeLabel =
              beforeStat && beforeStat.attemptsCount > 0
                ? `${beforeStat.masteryScore}%`
                : 'Unassessed';
            const afterVal = afterStat?.masteryScore ?? 50;
            const delta =
              beforeStat && beforeStat.attemptsCount > 0
                ? afterVal - beforeStat.masteryScore
                : null;

            return (
              <div
                key={entry.tag}
                className="flex min-h-[44px] flex-col gap-2 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-sm text-neutral-100">{entry.label}</span>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono tabular-nums">
                  <span className="text-neutral-500">{beforeLabel}</span>
                  <ArrowRight className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
                  <span className={`font-medium ${getMasteryTextClass(afterVal)}`}>
                    {afterVal}%
                  </span>
                  {delta !== null ? (
                    <Badge
                      tone={delta > 0 ? 'pass' : delta < 0 ? 'fail' : 'neutral'}
                    >
                      {delta > 0 ? `+${delta}%` : `${delta}%`}
                    </Badge>
                  ) : (
                    <Badge tone="crimson">Calibrated</Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 border-t border-neutral-800 pt-4">
          <Button
            variant="outline"
            size="md"
            onClick={onReturnDashboard}
            className="w-full sm:w-auto"
          >
            <LayoutDashboard className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
            Back to Dashboard
          </Button>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Button
              variant="secondary"
              size="md"
              onClick={() => onNewDrill(5)}
              className="w-full sm:w-auto px-3 sm:px-4"
            >
              <Flame className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
              5-Q Drill
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => onNewDrill(10)}
              className="w-full sm:w-auto px-3 sm:px-4"
            >
              <Flame className="h-4 w-4" strokeWidth={1.5} />
              10-Q Drill
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
