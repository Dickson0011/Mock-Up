import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Circle,
  Code2,
  Clock,
  Layers,
  X,
} from 'lucide-react';
import { FormattedInlineText } from '@/components/ui/FormattedInlineText';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { CONCEPT_TAXONOMY, TAXONOMY_MAP } from '@/data/taxonomy';
import { getQuestionStatus } from '@/engine/telemetry';
import { useAppState } from '@/hooks/useAppState';
import { formatDifficultyLabel, getDifficultyTone } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CodingChallenge, ConceptTag } from '@/types/schema';

interface CodingLabViewProps {
  selectedTag: 'all' | ConceptTag;
  onSelectTag: (tag: 'all' | ConceptTag) => void;
  onOpenChallenge: (challenge: CodingChallenge) => void;
}

type SubtypeFilter = 'all' | 'js-utility' | 'ui-component';

export function CodingLabView({
  selectedTag,
  onSelectTag,
  onOpenChallenge,
}: CodingLabViewProps) {
  const { challenges, storageState, toggleBookmark } = useAppState();
  const [subtype, setSubtype] = useState<SubtypeFilter>('all');

  const filtered = useMemo(() => {
    return challenges.filter((c) => {
      if (subtype !== 'all' && c.subtype !== subtype) return false;
      if (selectedTag !== 'all' && !c.tags.includes(selectedTag)) return false;
      return true;
    });
  }, [challenges, selectedTag, subtype]);

  const jsUtilities = filtered.filter((c) => c.subtype === 'js-utility');
  const uiComponents = filtered.filter((c) => c.subtype === 'ui-component');

  function renderChallengeSection(
    title: string,
    subtitle: string,
    icon: React.ReactNode,
    items: CodingChallenge[]
  ) {
    if (items.length === 0) return null;

    return (
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            {icon}
            <h2 className="text-base font-medium text-neutral-50">{title}</h2>
            <span className="font-mono text-xs text-neutral-500 tabular-nums">
              ({items.length})
            </span>
          </div>
          <span className="hidden text-xs text-neutral-500 sm:inline">{subtitle}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((c) => {
            const status = getQuestionStatus(c.id, storageState.attempts);
            const isBookmarked = storageState.bookmarkedIds.includes(c.id);

            return (
              <Card
                key={c.id}
                className="flex flex-col justify-between p-4 sm:p-5 transition-colors duration-150 hover:border-neutral-700"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                      {status === 'mastered' ? (
                        <CheckCircle2
                          className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 text-emerald-500"
                          strokeWidth={1.5}
                          aria-label="Mastered"
                        />
                      ) : status === 'needs-review' ? (
                        <AlertCircle
                          className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 text-amber-500"
                          strokeWidth={1.5}
                          aria-label="Needs Review"
                        />
                      ) : (
                        <Circle
                          className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 text-neutral-500"
                          strokeWidth={1.5}
                          aria-label="Unsolved"
                        />
                      )}
                      <h3 className="line-clamp-2 sm:truncate text-sm font-medium text-neutral-100">
                        {c.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleBookmark(c.id)}
                      aria-label={
                        isBookmarked ? 'Remove bookmark' : 'Bookmark challenge'
                      }
                      className="flex h-9 w-9 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-800 hover:text-amber-400 cursor-pointer"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          isBookmarked ? 'fill-amber-400 text-amber-400' : ''
                        }`}
                        strokeWidth={1.5}
                      />
                    </button>
                  </div>

                  <p className="line-clamp-2 text-xs leading-5 text-neutral-400">
                    <FormattedInlineText text={c.promptMarkdown} />
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={getDifficultyTone(c.difficulty)}>
                      {formatDifficultyLabel(c.difficulty)}
                    </Badge>
                    {c.tags.map((tag) => (
                      <Badge key={tag} tone="neutral">
                        {TAXONOMY_MAP[tag]?.shortLabel ?? tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 pt-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-neutral-500 tabular-nums">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                    ~{c.targetMinutes}m · {c.requirements.length} checks
                  </span>

                  <Button
                    variant={status === 'mastered' ? 'secondary' : 'primary'}
                    size="sm"
                    onClick={() => onOpenChallenge(c)}
                  >
                    Open Workspace
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-[28px] leading-[1.15] font-normal text-neutral-50">
            Coding Lab
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Auto-graded in-browser Sandpack challenges across JS utilities and accessible React UI components
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="grid h-10 sm:h-9 w-full grid-cols-3 items-center rounded-lg border border-neutral-800 bg-neutral-900 p-1 sm:inline-flex sm:w-auto">
            {(
              [
                { id: 'all', label: `All (${challenges.length})` },
                { id: 'js-utility', label: 'JS Utilities' },
                { id: 'ui-component', label: 'UI Components' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubtype(tab.id)}
                className={cn(
                  'h-8 sm:h-7 rounded-md px-2 sm:px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer',
                  subtype === tab.id
                    ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                    : 'text-neutral-400 hover:text-neutral-100 border border-transparent'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter coding challenges by concept tag"
            value={selectedTag}
            onChange={(e) => onSelectTag(e.target.value as 'all' | ConceptTag)}
            className="h-11 sm:h-9 w-full sm:w-auto rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-0 text-base sm:text-xs text-neutral-100 focus:border-red-500 focus:outline-none cursor-pointer"
          >
            <option value="all">Concept: All 9</option>
            {CONCEPT_TAXONOMY.map((t) => (
              <option key={t.tag} value={t.tag}>
                {t.label}
              </option>
            ))}
          </select>

          {selectedTag !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectTag('all')}
              className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 text-xs text-red-400 hover:text-red-300 cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
              Clear
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center text-xs text-neutral-500">
          No coding challenges match the selected concept tag. Try switching to All concepts.
        </Card>
      ) : (
        <div className="space-y-8">
          {renderChallengeSection(
            'JS Utilities & Polyfills',
            'Vanilla JS + Jest unit test suites',
            <Code2 className="h-4 w-4 text-red-500" strokeWidth={1.5} />,
            jsUtilities
          )}
          {renderChallengeSection(
            'React UI Component Builds',
            'Live preview + @testing-library/react accessibility checks',
            <Layers className="h-4 w-4 text-emerald-500" strokeWidth={1.5} />,
            uiComponents
          )}
        </div>
      )}
    </main>
  );
}
