import { RefreshCw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { CONCEPT_TAXONOMY } from '@/data/taxonomy';
import type { QuestionStatus } from '@/engine/telemetry';
import type { ConceptTag, Difficulty } from '@/types/schema';

export type ModeFilter = 'all' | 'mcq' | 'js-utility' | 'ui-component';
export type SourceFilter = 'all' | 'bundled' | 'synced';

export interface BankFilters {
  search: string;
  mode: ModeFilter;
  difficulty: 'all' | Difficulty;
  tag: 'all' | ConceptTag;
  status: 'all' | QuestionStatus;
  source: SourceFilter;
}

interface FilterBarProps {
  filters: BankFilters;
  onChange: (next: BankFilters) => void;
  totalMatching: number;
  onOpenSync: () => void;
}

const selectClass =
  'h-9 rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-xs text-neutral-100 transition-colors duration-150 focus:border-red-500 focus:outline-none cursor-pointer';

export function FilterBar({
  filters,
  onChange,
  totalMatching,
  onOpenSync,
}: FilterBarProps) {
  const hasActiveFilters =
    filters.search !== '' ||
    filters.mode !== 'all' ||
    filters.difficulty !== 'all' ||
    filters.tag !== 'all' ||
    filters.status !== 'all' ||
    filters.source !== 'all';

  return (
    <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search"
            className="h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 pl-9 pr-3 text-xs text-neutral-100 placeholder:text-neutral-500 transition-colors duration-150 focus:border-red-500 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by mode"
          value={filters.mode}
          onChange={(e) =>
            onChange({ ...filters, mode: e.target.value as ModeFilter })
          }
          className={selectClass}
        >
          <option value="all">Mode: All</option>
          <option value="mcq">MCQ / Output</option>
          <option value="js-utility">JS Utility</option>
          <option value="ui-component">UI Component</option>
        </select>

        <select
          aria-label="Filter by difficulty"
          value={filters.difficulty}
          onChange={(e) =>
            onChange({
              ...filters,
              difficulty: e.target.value as BankFilters['difficulty'],
            })
          }
          className={selectClass}
        >
          <option value="all">Difficulty: All</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>

        <select
          aria-label="Filter by concept tag"
          value={filters.tag}
          onChange={(e) =>
            onChange({ ...filters, tag: e.target.value as BankFilters['tag'] })
          }
          className={selectClass}
        >
          <option value="all">Concept: All 9</option>
          {CONCEPT_TAXONOMY.map((t) => (
            <option key={t.tag} value={t.tag}>
              {t.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) =>
            onChange({
              ...filters,
              status: e.target.value as BankFilters['status'],
            })
          }
          className={selectClass}
        >
          <option value="all">Status: All</option>
          <option value="unsolved">Unsolved</option>
          <option value="needs-review">Needs Review</option>
          <option value="mastered">Mastered</option>
        </select>

        <select
          aria-label="Filter by origin"
          value={filters.source}
          onChange={(e) =>
            onChange({ ...filters, source: e.target.value as SourceFilter })
          }
          className={selectClass}
        >
          <option value="all">Origin: All</option>
          <option value="bundled">Pre-seeded</option>
          <option value="synced">Live Synced</option>
        </select>

        <Button variant="secondary" size="md" onClick={onOpenSync}>
          <RefreshCw className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
          Sync GitHub
        </Button>
      </div>

      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span className="font-mono tabular-nums">
          {totalMatching} {totalMatching === 1 ? 'question' : 'questions'}
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() =>
              onChange({
                search: '',
                mode: 'all',
                difficulty: 'all',
                tag: 'all',
                status: 'all',
                source: 'all',
              })
            }
            className="inline-flex items-center gap-1 text-red-400 transition-colors duration-150 hover:text-red-300 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
