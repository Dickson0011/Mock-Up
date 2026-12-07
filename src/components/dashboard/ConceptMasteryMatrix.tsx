import { useMemo, useState } from 'react';
import { Code2, ListChecks } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import { CONCEPT_TAXONOMY } from '@/data/taxonomy';
import { useAppState } from '@/hooks/useAppState';
import { getMasteryBarClass, getMasteryTextClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ConceptTag } from '@/types/schema';

interface ConceptMasteryMatrixProps {
  onOpenTagMCQs: (tag: ConceptTag) => void;
  onOpenTagCoding: (tag: ConceptTag) => void;
}

interface RadarAxisPoint {
  tag: ConceptTag;
  indexLabel: string;
  shortLabel: string;
  attemptsCount: number;
  currentScore: number;
  baselineScore: number | null;
}

function getTierInfo(
  attemptsCount: number,
  masteryScore: number,
  counts: {
    solvedMcqs: number;
    totalMcqs: number;
    solvedCoding: number;
    totalCoding: number;
  }
): {
  badgeLabel: string;
  badgeTone: 'neutral' | 'fail' | 'signal' | 'pass';
  subtext: string;
} {
  const solvedTotal = counts.solvedMcqs + counts.solvedCoding;
  const totalQuestions = counts.totalMcqs + counts.totalCoding;

  if (attemptsCount === 0) {
    return {
      badgeLabel: 'Unassessed',
      badgeTone: 'neutral',
      subtext: `0/${counts.totalMcqs} MCQs · 0/${counts.totalCoding} Code`,
    };
  }
  if (masteryScore < 50) {
    return {
      badgeLabel: 'Weak Spot',
      badgeTone: 'fail',
      subtext: `${solvedTotal}/${totalQuestions} solved · Focus here`,
    };
  }
  if (masteryScore < 75) {
    return {
      badgeLabel: 'Shaky',
      badgeTone: 'signal',
      subtext: `${solvedTotal}/${totalQuestions} solved · Pass 1 build`,
    };
  }
  if (masteryScore < 90) {
    return {
      badgeLabel: 'Solid',
      badgeTone: 'pass',
      subtext: `${solvedTotal}/${totalQuestions} solved · Try Hard`,
    };
  }
  return {
    badgeLabel: 'Ready',
    badgeTone: 'pass',
    subtext: `${solvedTotal}/${totalQuestions} solved · Maintained`,
  };
}

function CompetencyRadar({
  axes,
  isUncalibrated,
  hoveredIndex,
  onHover,
  onSelect,
}: {
  axes: RadarAxisPoint[];
  isUncalibrated: boolean;
  hoveredIndex: number | null;
  onHover: (idx: number | null) => void;
  onSelect: (tag: ConceptTag) => void;
}) {
  const cx = 120;
  const cy = 120;
  const maxR = 82;
  const count = axes.length;

  const pointAt = (index: number, pct: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (pct / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const ringPath = (pct: number) =>
    axes
      .map((_, i) => {
        const pt = pointAt(i, pct);
        return `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(' ') + ' Z';

  const hasBaselineLayer =
    !isUncalibrated && axes.some((a) => a.baselineScore !== null);

  const baselinePath =
    axes
      .map((a, i) => {
        const val = a.baselineScore ?? 0;
        const pt = pointAt(i, Math.max(6, val));
        return `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(' ') + ' Z';

  const currentPath =
    axes
      .map((a, i) => {
        const val = a.attemptsCount > 0 ? a.currentScore : 6;
        const pt = pointAt(i, Math.max(6, val));
        return `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(' ') + ' Z';

  const solidCount = axes.filter(
    (a) => a.attemptsCount > 0 && a.currentScore >= 75
  ).length;
  const needsWorkCount = axes.filter(
    (a) => a.attemptsCount > 0 && a.currentScore < 75
  ).length;
  const unassessedCount = axes.filter((a) => a.attemptsCount === 0).length;

  return (
    <div className="flex flex-col rounded-lg border border-neutral-800 bg-neutral-950 p-4">
      <div className="relative flex items-center justify-center">
        <svg
          viewBox="0 0 240 240"
          className="h-52 w-52 sm:h-56 sm:w-56 max-w-full select-none"
          role="img"
          aria-label="9-axis frontend competency profile"
        >
          {/* Concentric calibration rings */}
          {[25, 50, 75, 100].map((pct) => (
            <path
              key={pct}
              d={ringPath(pct)}
              fill="none"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeDasharray={isUncalibrated ? '3 3' : undefined}
              strokeWidth={1}
            />
          ))}

          {/* 75% solid threshold ring */}
          <path
            d={ringPath(75)}
            fill="none"
            stroke="rgba(239, 68, 68, 0.35)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />

          {/* Radial spokes & axis numbers */}
          {axes.map((s, i) => {
            const outer = pointAt(i, 100);
            const labelPt = pointAt(i, 118);
            const isHovered = hoveredIndex === i;
            return (
              <g key={s.tag}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={
                    isHovered
                      ? 'rgba(239, 68, 68, 0.5)'
                      : 'rgba(255, 255, 255, 0.07)'
                  }
                  strokeDasharray={isUncalibrated ? '2 3' : undefined}
                  strokeWidth={1}
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="font-mono text-xs"
                  fill={isHovered ? '#F87171' : '#737373'}
                >
                  {s.indexLabel}
                </text>
              </g>
            );
          })}

          {/* Layer 1: Faint dashed gray baseline polygon */}
          {hasBaselineLayer && (
            <path
              d={baselinePath}
              fill="rgba(163, 163, 163, 0.06)"
              stroke="rgba(163, 163, 163, 0.5)"
              strokeWidth={1.25}
              strokeDasharray="4 3"
              strokeLinejoin="round"
            />
          )}

          {/* Layer 2: Translucent Crimson (red-500) live mastery polygon */}
          {!isUncalibrated && (
            <>
              <path
                d={currentPath}
                fill="rgba(239, 68, 68, 0.18)"
                stroke="#EF4444"
                strokeWidth={1.75}
                strokeLinejoin="round"
              />
              {axes.map((s, i) => {
                if (s.attemptsCount === 0) return null;
                const pt = pointAt(i, Math.max(6, s.currentScore));
                const isHovered = hoveredIndex === i;
                const nodeFill =
                  s.currentScore >= 75
                    ? '#10B981'
                    : s.currentScore >= 50
                      ? '#F59E0B'
                      : '#F43F5E';
                return (
                  <circle
                    key={s.tag}
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 4.5 : 3.2}
                    fill={nodeFill}
                    stroke="#0A0A0A"
                    strokeWidth={1.5}
                    className="cursor-pointer transition-[r] duration-150"
                    onMouseEnter={() => onHover(i)}
                    onMouseLeave={() => onHover(null)}
                    onClick={() => onSelect(s.tag)}
                  />
                );
              })}
            </>
          )}
        </svg>

        {isUncalibrated && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center">
            <span className="rounded-md border border-neutral-800 bg-neutral-950/90 px-3 py-1.5 text-xs text-neutral-500">
              Run diagnostic to plot your skill map
            </span>
          </div>
        )}
      </div>

      {/* Legend & hover readout */}
      <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-2 border-t border-neutral-800 pt-3 text-xs text-neutral-500">
        <div className="flex items-center gap-3">
          {!isUncalibrated ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3 border-t border-dashed border-neutral-400" />
                Baseline
              </span>
              <span className="inline-flex items-center gap-1.5 text-neutral-300">
                <span className="inline-block h-0.5 w-3 bg-red-500" />
                Current
              </span>
            </>
          ) : (
            <span>Awaiting baseline</span>
          )}
        </div>
        <span className="font-mono tabular-nums text-neutral-400">
          {hoveredIndex !== null
            ? `${axes[hoveredIndex].shortLabel}: ${
                axes[hoveredIndex].attemptsCount === 0
                  ? 'Unassessed'
                  : `${axes[hoveredIndex].currentScore}%`
              }`
            : isUncalibrated
              ? '9 pillars unassessed'
              : 'Tap node to drill'}
        </span>
      </div>

      {/* Tier distribution summary */}
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-neutral-800 pt-3">
        <div className="rounded-md border border-neutral-800/80 bg-neutral-900 px-2.5 py-2 text-center">
          <div className="font-mono text-sm font-medium text-emerald-400 tabular-nums">
            {solidCount}
          </div>
          <div className="text-xs text-neutral-500">Solid</div>
        </div>
        <div className="rounded-md border border-neutral-800/80 bg-neutral-900 px-2.5 py-2 text-center">
          <div className="font-mono text-sm font-medium text-amber-400 tabular-nums">
            {needsWorkCount}
          </div>
          <div className="text-xs text-neutral-500">Developing</div>
        </div>
        <div className="rounded-md border border-neutral-800/80 bg-neutral-900 px-2.5 py-2 text-center">
          <div className="font-mono text-sm font-medium text-neutral-400 tabular-nums">
            {unassessedCount}
          </div>
          <div className="text-xs text-neutral-500">Unassessed</div>
        </div>
      </div>
    </div>
  );
}

export function ConceptMasteryMatrix({
  onOpenTagMCQs,
  onOpenTagCoding,
}: ConceptMasteryMatrixProps) {
  const {
    mcqs,
    challenges,
    storageState,
    effectiveTagStats,
    totalAttempts,
  } = useAppState();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const solvedIds = useMemo(
    () =>
      new Set(
        storageState.attempts
          .filter((a) => a.passed && !a.usedSolutionReveal)
          .map((a) => a.questionId)
      ),
    [storageState.attempts]
  );

  const countsByTag = useMemo(() => {
    const map = {} as Record<
      ConceptTag,
      {
        solvedMcqs: number;
        totalMcqs: number;
        solvedCoding: number;
        totalCoding: number;
      }
    >;
    for (const entry of CONCEPT_TAXONOMY) {
      const tagMcqs = mcqs.filter((m) => m.tags.includes(entry.tag));
      const tagCoding = challenges.filter((c) => c.tags.includes(entry.tag));
      map[entry.tag] = {
        totalMcqs: tagMcqs.length,
        solvedMcqs: tagMcqs.filter((m) => solvedIds.has(m.id)).length,
        totalCoding: tagCoding.length,
        solvedCoding: tagCoding.filter((c) => solvedIds.has(c.id)).length,
      };
    }
    return map;
  }, [challenges, mcqs, solvedIds]);

  const radarAxes: RadarAxisPoint[] = CONCEPT_TAXONOMY.map((entry, idx) => {
    const stat = effectiveTagStats[entry.tag];
    const baseVal = storageState.baselineScores?.[entry.tag] ?? null;
    return {
      tag: entry.tag,
      indexLabel: String(idx + 1).padStart(2, '0'),
      shortLabel: entry.shortLabel,
      attemptsCount: stat.attemptsCount,
      currentScore: stat.masteryScore,
      baselineScore: baseVal,
    };
  });

  const isUncalibrated = totalAttempts === 0;

  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-800 pb-4">
        <div>
          <h2 className="text-base font-medium text-neutral-50">
            Concept Mastery Matrix
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            Your live skill map across 9 core frontend interview pillars
          </p>
        </div>
        <span className="font-mono text-xs text-neutral-500 tabular-nums">
          Target: 75% Solid
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <CompetencyRadar
            axes={radarAxes}
            isUncalibrated={isUncalibrated}
            hoveredIndex={hoveredIndex}
            onHover={setHoveredIndex}
            onSelect={onOpenTagMCQs}
          />
        </div>

        <div className="divide-y divide-neutral-800/80 xl:col-span-7">
          {CONCEPT_TAXONOMY.map((entry, idx) => {
            const stat = effectiveTagStats[entry.tag];
            const counts = countsByTag[entry.tag];
            const isUnassessed = stat.attemptsCount === 0;
            const hasCoding = counts.totalCoding > 0;
            const tier = getTierInfo(
              stat.attemptsCount,
              stat.masteryScore,
              counts
            );
            const isHovered = hoveredIndex === idx;

            return (
              <div
                key={entry.tag}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={cn(
                  'group sm:-mx-2 flex flex-col gap-2.5 sm:gap-2 rounded-lg py-3 sm:px-2 sm:py-2.5 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between',
                  isHovered && 'bg-neutral-800/40'
                )}
              >
                <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                    <span className="w-5 shrink-0 font-mono text-xs text-neutral-500 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-neutral-100">
                        {entry.label}
                      </div>
                      <div className="truncate text-xs text-neutral-500 tabular-nums">
                        {tier.subtext}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`sm:hidden shrink-0 font-mono text-xs font-medium tabular-nums ${
                      isUnassessed
                        ? 'text-neutral-500'
                        : getMasteryTextClass(stat.masteryScore)
                    }`}
                  >
                    {isUnassessed ? '—' : `${stat.masteryScore}%`}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 sm:contents">
                  <div className="shrink-0 sm:w-24 sm:flex sm:justify-start">
                    <Badge tone={tier.badgeTone}>{tier.badgeLabel}</Badge>
                  </div>

                  <div className="flex flex-1 items-center gap-2.5 sm:w-28 sm:flex-none shrink-0">
                    <div className="relative h-2 flex-1 overflow-hidden rounded bg-neutral-800">
                      {!isUnassessed && (
                        <div
                          className={`h-full transition-[width] duration-300 ease-bench ${getMasteryBarClass(
                            stat.masteryScore
                          )}`}
                          style={{ width: `${stat.masteryScore}%` }}
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute top-0 bottom-0 w-px bg-neutral-50/25"
                        style={{ left: '75%' }}
                      />
                    </div>
                    <span
                      className={`hidden sm:inline w-9 text-right font-mono text-xs font-medium tabular-nums ${
                        isUnassessed
                          ? 'text-neutral-500'
                          : getMasteryTextClass(stat.masteryScore)
                      }`}
                    >
                      {isUnassessed ? '—' : `${stat.masteryScore}%`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center sm:justify-end sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenTagMCQs(entry.tag)}
                    className="inline-flex h-9 sm:h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-neutral-800 bg-neutral-950 px-2.5 sm:px-2 text-xs font-medium text-neutral-300 transition-colors duration-150 hover:border-red-500/40 hover:text-neutral-50 cursor-pointer"
                  >
                    <ListChecks className="h-3.5 w-3.5" strokeWidth={1.5} />
                    MCQs
                  </button>
                  <button
                    type="button"
                    disabled={!hasCoding}
                    title={
                      hasCoding
                        ? `Open coding challenges for ${entry.label}`
                        : 'No coding challenges mapped to this pillar yet'
                    }
                    onClick={() => onOpenTagCoding(entry.tag)}
                    className="inline-flex h-9 sm:h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-neutral-800 bg-neutral-950 px-2.5 sm:px-2 text-xs font-medium text-neutral-300 transition-colors duration-150 hover:border-red-500/40 hover:text-neutral-50 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                  >
                    <Code2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Code
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
