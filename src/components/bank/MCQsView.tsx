import { useMemo, useState } from 'react';
import { Play, Search, X } from 'lucide-react';
import { QuestionTable } from '@/components/bank/QuestionTable';
import { Button } from '@/components/ui/primitives';
import { CONCEPT_TAXONOMY } from '@/data/taxonomy';
import { getQuestionStatus, type QuestionStatus } from '@/engine/telemetry';
import { useAppState } from '@/hooks/useAppState';
import type { ConceptTag, Difficulty, MCQItem, QuestionItem } from '@/types/schema';

interface MCQsViewProps {
  selectedTag: 'all' | ConceptTag;
  onSelectTag: (tag: 'all' | ConceptTag) => void;
  onStartSprint: (size: 5 | 10, focusTag?: ConceptTag) => void;
  onOpenQuestion: (q: QuestionItem) => void;
}

const selectClass =
  'h-11 sm:h-9 w-full sm:w-auto rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-0 text-base sm:text-xs text-neutral-100 transition-colors duration-150 focus:border-red-500 focus:outline-none cursor-pointer';

export function MCQsView({
  selectedTag,
  onSelectTag,
  onStartSprint,
  onOpenQuestion,
}: MCQsViewProps) {
  const { mcqs, storageState } = useAppState();
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all');
  const [status, setStatus] = useState<'all' | QuestionStatus>('all');

  const filteredMcqs = useMemo<MCQItem[]>(() => {
    const query = search.trim().toLowerCase();
    return mcqs.filter((q) => {
      if (selectedTag !== 'all' && !q.tags.includes(selectedTag)) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      if (status !== 'all') {
        const st = getQuestionStatus(q.id, storageState.attempts);
        if (st !== status) return false;
      }
      if (query) {
        const hay = `${q.title} ${q.promptMarkdown} ${q.sourceRepo ?? ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [difficulty, mcqs, search, selectedTag, status, storageState.attempts]);

  const hasFilters =
    search !== '' ||
    selectedTag !== 'all' ||
    difficulty !== 'all' ||
    status !== 'all';

  const activeFocusTag = selectedTag === 'all' ? undefined : selectedTag;

  return (
    <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-[28px] leading-[1.15] font-normal text-neutral-50">
            MCQs &amp; Output Prediction
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Timed mental-model checks across {mcqs.length} questions — launch a quick sprint or filter by pillar
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center shrink-0">
          <Button
            variant="primary"
            size="md"
            disabled={filteredMcqs.length === 0}
            onClick={() => onStartSprint(5, activeFocusTag)}
            className="w-full sm:w-auto"
          >
            <Play className="h-4 w-4" strokeWidth={1.5} />
            5-Question Sprint
          </Button>
          <Button
            variant="secondary"
            size="md"
            disabled={filteredMcqs.length === 0}
            onClick={() => onStartSprint(10, activeFocusTag)}
            className="w-full sm:w-auto"
          >
            <Play className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
            10-Question Sprint
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3.5 sm:p-4">
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:min-w-[220px] sm:flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-3.5 sm:top-2.5 h-4 w-4 text-neutral-500"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="h-11 sm:h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 pl-9 pr-3 text-base sm:text-xs text-neutral-100 placeholder:text-neutral-500 transition-colors duration-150 focus:border-red-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by concept tag"
            value={selectedTag}
            onChange={(e) =>
              onSelectTag(e.target.value as 'all' | ConceptTag)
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
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as 'all' | Difficulty)
            }
            className={selectClass}
          >
            <option value="all">Difficulty: All</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as 'all' | QuestionStatus)
            }
            className={selectClass}
          >
            <option value="all">Status: All</option>
            <option value="unsolved">Unsolved</option>
            <option value="needs-review">Needs Review</option>
            <option value="mastered">Mastered</option>
          </select>

          <div className="flex items-center justify-between pt-1 sm:ml-auto sm:justify-end sm:gap-3 sm:pl-2 sm:pt-0 text-xs text-neutral-500">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {filteredMcqs.length} {filteredMcqs.length === 1 ? 'MCQ' : 'MCQs'}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  onSelectTag('all');
                  setDifficulty('all');
                  setStatus('all');
                }}
                className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 whitespace-nowrap text-red-400 transition-colors duration-150 hover:text-red-300 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <QuestionTable questions={filteredMcqs} onOpenQuestion={onOpenQuestion} />
    </main>
  );
}
