import { useState } from 'react';
import { Flame, Play } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { ALL_CONCEPT_TAGS } from '@/data/taxonomy';
import { useAppState } from '@/hooks/useAppState';
import { getMasteryTextClass } from '@/lib/format';
import { cn } from '@/lib/utils';

interface DrillLauncherProps {
  onLaunchDrill: (size: 5 | 10) => void;
  onLaunchBaseline: () => void;
}

export function DrillLauncher({
  onLaunchDrill,
  onLaunchBaseline,
}: DrillLauncherProps) {
  const { effectiveTagStats, totalAttempts } = useAppState();
  const [size, setSize] = useState<5 | 10>(5);

  const assessedWeakConcepts = ALL_CONCEPT_TAGS.map((tag) => effectiveTagStats[tag])
    .filter((stat) => stat.attemptsCount > 0 && stat.masteryScore < 75)
    .sort((a, b) => a.masteryScore - b.masteryScore)
    .slice(0, 3);

  const untestedConcepts = ALL_CONCEPT_TAGS.map((tag) => effectiveTagStats[tag])
    .filter((stat) => stat.attemptsCount === 0)
    .slice(0, 3 - assessedWeakConcepts.length);

  const isUncalibrated = totalAttempts === 0;

  return (
    <Card className="flex flex-col justify-between border-neutral-800 p-4 sm:p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-base font-medium text-neutral-50">
            <Flame className="h-4 w-4 text-red-500" strokeWidth={1.5} />
            <span>Adaptive Weakness Drill</span>
          </div>
          <span className="font-mono text-xs text-neutral-500">70 / 30 mix</span>
        </div>

        {isUncalibrated ? (
          <div className="mt-4 space-y-3">
            <p className="text-xs leading-5 text-neutral-400">
              Your skill profile is uncalibrated. Run the 9-question Baseline Diagnostic first so drills target real weak spots rather than guessing.
            </p>
            <div className="rounded-lg border border-dashed border-neutral-800 bg-neutral-950 p-4 text-xs text-neutral-500">
              No assessed weak concepts yet. Complete your first diagnostic or solve any question to unlock targeted remediation.
            </div>
          </div>
        ) : (
          <>
            <p className="mt-2 text-xs leading-5 text-neutral-400">
              Builds a mixed coding and output-prediction queue prioritized by weak pillars, prior misses, and unassessed concepts.
            </p>

            <div className="mt-5 space-y-2">
              <div className="text-xs font-medium text-neutral-400">
                {assessedWeakConcepts.length > 0
                  ? 'Priority drill targets'
                  : 'Next unassessed concepts'}
              </div>

              {assessedWeakConcepts.map((item, idx) => (
                <div
                  key={item.tag}
                  className="flex h-10 items-center justify-between rounded-lg border border-neutral-800 bg-neutral-950 px-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="truncate text-sm text-neutral-100">
                      {item.label}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-xs font-medium tabular-nums ${getMasteryTextClass(
                      item.masteryScore
                    )}`}
                  >
                    {item.masteryScore}%
                  </span>
                </div>
              ))}

              {untestedConcepts.map((item, idx) => (
                <div
                  key={item.tag}
                  className="flex h-10 items-center justify-between rounded-lg border border-neutral-800 bg-neutral-950 px-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">
                      0{assessedWeakConcepts.length + idx + 1}
                    </span>
                    <span className="truncate text-sm text-neutral-100">
                      {item.label}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-neutral-500">
                    Untested
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-6 space-y-3 border-t border-neutral-800 pt-4">
        {!isUncalibrated && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-neutral-400">Session length</span>
            <div className="inline-flex w-full sm:w-auto rounded-lg border border-neutral-800 bg-neutral-950 p-1">
              {([5, 10] as const).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => setSize(len)}
                  className={cn(
                    'h-9 sm:h-7 flex-1 sm:flex-none rounded-md px-3 text-xs font-medium transition-colors duration-150 cursor-pointer',
                    size === len
                      ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                      : 'text-neutral-500 hover:text-neutral-100 border border-transparent'
                  )}
                >
                  {len} Questions
                </button>
              ))}
            </div>
          </div>
        )}

        {isUncalibrated ? (
          <Button
            variant="primary"
            size="md"
            className="w-full"
            onClick={onLaunchBaseline}
          >
            <Play className="h-4 w-4" strokeWidth={1.5} />
            Run 9-Question Baseline
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            className="w-full"
            onClick={() => onLaunchDrill(size)}
          >
            <Play className="h-4 w-4" strokeWidth={1.5} />
            Launch Weakness Drill
          </Button>
        )}
      </div>
    </Card>
  );
}
