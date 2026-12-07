import { useState } from 'react';
import { Check, ExternalLink, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { Badge, Button, Dialog, DialogContent } from '@/components/ui/primitives';
import { GITHUB_QUESTION_SOURCES } from '@/data/sources';
import { CONCEPT_TAXONOMY } from '@/data/taxonomy';
import { useAppState } from '@/hooks/useAppState';
import { formatRelativeTime } from '@/lib/format';
import type { ConceptTag, SyncSourceResult } from '@/types/schema';

interface SyncBankModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SyncBankModal({ open, onOpenChange }: SyncBankModalProps) {
  const {
    syncedCache,
    isSyncing,
    syncSources,
    syncCustomPack,
    resetSyncedBank,
  } = useAppState();

  const runtimeSources = GITHUB_QUESTION_SOURCES.filter(
    (s) => s.runtimeSyncSupported
  );
  const buildTimeSources = GITHUB_QUESTION_SOURCES.filter(
    (s) => !s.runtimeSyncSupported
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(
    runtimeSources.map((s) => s.id)
  );
  const [customUrl, setCustomUrl] = useState('');
  const [customTag, setCustomTag] = useState<ConceptTag>('js-builtins-polyfills');
  const [lastResults, setLastResults] = useState<SyncSourceResult[]>([]);

  function toggleId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSyncSelected() {
    if (selectedIds.length === 0) return;
    const results = await syncSources(selectedIds);
    setLastResults(results);
  }

  async function handleSyncCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customUrl.trim()) return;
    const res = await syncCustomPack(customUrl.trim(), [customTag]);
    setLastResults([res]);
    if (!res.error) setCustomUrl('');
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Multi-Repo GitHub Bank & Live Sync"
        description="Pre-seeded across 7 MIT-licensed repositories at build time. Pull live MCQ updates or import custom raw Markdown and JSON packs."
      >
        <div className="space-y-5 text-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-neutral-100">
                Live runtime MCQ feeds
              </span>
              {syncedCache.lastSyncedAt && (
                <span className="font-mono text-xs text-neutral-500">
                  Synced {formatRelativeTime(syncedCache.lastSyncedAt)}
                </span>
              )}
            </div>

            <div className="space-y-2">
              {runtimeSources.map((src) => {
                const checked = selectedIds.includes(src.id);
                const cachedResult = syncedCache.sourceResults[src.id];
                return (
                  <label
                    key={src.id}
                    className="flex items-start gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3 transition-colors duration-150 hover:border-neutral-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleId(src.id)}
                      className="mt-1 accent-red-600"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-neutral-100">
                          {src.name}
                        </span>
                        <Badge tone="neutral">{src.license}</Badge>
                        {cachedResult && !cachedResult.error && (
                          <span className="font-mono text-xs text-red-400 tabular-nums">
                            {cachedResult.fetchedCount} synced
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-neutral-400">{src.description}</p>
                      <div className="mt-1 font-mono text-xs text-neutral-500">
                        {src.repo}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <Button
                variant="primary"
                size="md"
                disabled={isSyncing || selectedIds.length === 0}
                onClick={handleSyncSelected}
                className="w-full sm:w-auto"
              >
                {isSyncing ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                ) : (
                  <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
                )}
                Sync Selected Repos
              </Button>

              {(syncedCache.mcqs.length > 0 || syncedCache.challenges.length > 0) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await resetSyncedBank();
                    setLastResults([]);
                  }}
                  className="w-full sm:w-auto"
                >
                  <Trash2 className="h-4 w-4 text-rose-400" strokeWidth={1.5} />
                  Reset to Bundled Baseline
                </Button>
              )}
            </div>
          </div>

          <form
            onSubmit={handleSyncCustom}
            className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-950 p-4"
          >
            <div className="text-sm font-medium text-neutral-100">
              Import custom raw Markdown quiz or JSON pack
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://raw.githubusercontent.com/owner/repo/main/quiz.md"
                className="h-11 sm:h-9 flex-1 rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-base sm:text-xs text-neutral-100 placeholder:text-neutral-500 focus:border-red-500 focus:outline-none"
              />
              <select
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value as ConceptTag)}
                className="h-11 sm:h-9 rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-base sm:text-xs text-neutral-100"
              >
                {CONCEPT_TAXONOMY.map((t) => (
                  <option key={t.tag} value={t.tag}>
                    Fallback: {t.shortLabel}
                  </option>
                ))}
              </select>
              <Button
                type="submit"
                variant="secondary"
                size="md"
                disabled={isSyncing || !customUrl.trim()}
                className="w-full sm:w-auto"
              >
                Import URL
              </Button>
            </div>
          </form>

          {lastResults.length > 0 && (
            <div className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-950 p-3">
              <div className="text-xs font-medium text-neutral-100">Sync summary</div>
              {lastResults.map((res) => (
                <div
                  key={res.sourceId}
                  className="flex flex-col items-start gap-1 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-2"
                >
                  <span className="truncate text-neutral-400">{res.sourceName}</span>
                  {res.error ? (
                    <Badge tone="fail">{res.error}</Badge>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-mono text-emerald-400 tabular-nums">
                      <Check className="h-4 w-4" strokeWidth={1.5} />
                      +{res.addedCount} added, {res.updatedCount} updated ({res.skippedInvalid} skipped)
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3 border-t border-neutral-800 pt-4">
            <div className="text-xs font-medium text-neutral-400">
              Pre-seeded MIT repositories (curated and Jest-verified)
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {buildTimeSources.map((src) => (
                <a
                  key={src.id}
                  href={`https://github.com/${src.repo}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-950 p-3 transition-colors duration-150 hover:border-neutral-700"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-neutral-100">
                      {src.name}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-xs text-neutral-500">
                      {src.repo}
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-neutral-500" strokeWidth={1.5} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
