import {
  parseGenericQuizMarkdown,
  parseJsonPack,
  parseLydiaHallieMarkdown,
} from '@/engine/parser';
import type {
  CodingChallenge,
  ConceptTag,
  MCQItem,
  SyncedBankCache,
  SyncSourceDefinition,
  SyncSourceResult,
} from '@/types/schema';

const DB_NAME = 'feforge_sync_db';
const DB_VERSION = 1;
const STORE_NAME = 'synced_bank';
const CACHE_KEY = 'primary';
const FALLBACK_LS_KEY = 'feforge_synced_bank_fallback_v1';

export function createEmptySyncedCache(): SyncedBankCache {
  return {
    version: 1,
    lastSyncedAt: null,
    mcqs: [],
    challenges: [],
    sourceResults: {},
  };
}

function openSyncDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadSyncedBankCache(): Promise<SyncedBankCache> {
  const db = await openSyncDb();
  if (db) {
    const result = await new Promise<SyncedBankCache | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(CACHE_KEY);
        req.onsuccess = () => resolve((req.result as SyncedBankCache) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    db.close();
    if (result && result.version === 1) return result;
  }

  try {
    const raw = window.localStorage.getItem(FALLBACK_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SyncedBankCache;
      if (parsed && parsed.version === 1) return parsed;
    }
  } catch {
    // Ignore storage errors
  }

  return createEmptySyncedCache();
}

export async function saveSyncedBankCache(cache: SyncedBankCache): Promise<void> {
  const db = await openSyncDb();
  if (db) {
    const saved = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(cache, CACHE_KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
    db.close();
    if (saved) return;
  }

  try {
    window.localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota errors
  }
}

export async function clearSyncedBankCache(): Promise<SyncedBankCache> {
  const empty = createEmptySyncedCache();
  await saveSyncedBankCache(empty);
  return empty;
}

export function mergeQuestionBanks<T extends { id: string }>(
  bundled: T[],
  synced: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of bundled) {
    map.set(item.id, item);
  }
  for (const item of synced) {
    if (!map.has(item.id)) {
      map.set(item.id, item);
    } else {
      // Preserve bundled canonical copy unless synced explicitly overrides
      const existing = map.get(item.id)!;
      map.set(item.id, { ...existing, ...item });
    }
  }
  return Array.from(map.values());
}

export async function syncFromSource(
  source: SyncSourceDefinition,
  existingCache: SyncedBankCache,
  fetcher: typeof fetch = fetch
): Promise<{ cache: SyncedBankCache; result: SyncSourceResult }> {
  const now = Date.now();
  const prevMcqIds = new Set(existingCache.mcqs.map((m) => m.id));
  const prevChallengeIds = new Set(existingCache.challenges.map((c) => c.id));

  let fetchedCount = 0;
  let addedCount = 0;
  let updatedCount = 0;
  let skippedInvalid = 0;

  const incomingMcqs: MCQItem[] = [];
  const incomingChallenges: CodingChallenge[] = [];

  try {
    for (const url of source.rawUrls) {
      const response = await fetcher(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} fetching ${url}`);
      }
      const text = await response.text();

      if (source.adapter === 'lydia-hallie-mcq') {
        const parsed = parseLydiaHallieMarkdown(text, {
          sourceRepo: source.repo,
          isSynced: true,
          fallbackTags: source.defaultTags,
        });
        incomingMcqs.push(...parsed.items);
        skippedInvalid += parsed.skipped;
      } else if (source.adapter === 'generic-mcq-md') {
        const parsed = parseGenericQuizMarkdown(text, {
          sourceRepo: source.repo,
          isSynced: true,
          fallbackTags: source.defaultTags,
        });
        incomingMcqs.push(...parsed.items);
        skippedInvalid += parsed.skipped;
      } else if (source.adapter === 'json-pack') {
        const parsed = parseJsonPack(text, {
          sourceRepo: source.repo,
          isSynced: true,
        });
        incomingMcqs.push(...parsed.mcqs);
        incomingChallenges.push(...parsed.challenges);
        skippedInvalid += parsed.skipped;
      }
    }

    fetchedCount = incomingMcqs.length + incomingChallenges.length;
    for (const item of incomingMcqs) {
      if (prevMcqIds.has(item.id)) updatedCount++;
      else addedCount++;
    }
    for (const item of incomingChallenges) {
      if (prevChallengeIds.has(item.id)) updatedCount++;
      else addedCount++;
    }

    const mergedMcqs = mergeQuestionBanks(existingCache.mcqs, incomingMcqs);
    const mergedChallenges = mergeQuestionBanks(
      existingCache.challenges,
      incomingChallenges
    );

    const result: SyncSourceResult = {
      sourceId: source.id,
      sourceName: source.name,
      fetchedCount,
      addedCount,
      updatedCount,
      skippedInvalid,
      syncedAt: now,
    };

    const nextCache: SyncedBankCache = {
      version: 1,
      lastSyncedAt: now,
      mcqs: mergedMcqs,
      challenges: mergedChallenges,
      sourceResults: {
        ...existingCache.sourceResults,
        [source.id]: result,
      },
    };

    await saveSyncedBankCache(nextCache);
    return { cache: nextCache, result };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown sync error';
    const result: SyncSourceResult = {
      sourceId: source.id,
      sourceName: source.name,
      fetchedCount: 0,
      addedCount: 0,
      updatedCount: 0,
      skippedInvalid: 0,
      syncedAt: now,
      error: message,
    };
    return {
      cache: {
        ...existingCache,
        sourceResults: {
          ...existingCache.sourceResults,
          [source.id]: result,
        },
      },
      result,
    };
  }
}

export async function syncCustomUrl(
  rawUrl: string,
  existingCache: SyncedBankCache,
  defaultTags: ConceptTag[] = ['js-builtins-polyfills'],
  fetcher: typeof fetch = fetch
): Promise<{ cache: SyncedBankCache; result: SyncSourceResult }> {
  const isJson = rawUrl.trim().toLowerCase().endsWith('.json');
  const customSource: SyncSourceDefinition = {
    id: `custom-${rawUrl.slice(-24)}`,
    name: 'Custom URL Pack',
    repo: rawUrl,
    license: 'MIT',
    description: 'User-provided raw Markdown quiz or JSON pack.',
    rawUrls: [rawUrl.trim()],
    adapter: isJson ? 'json-pack' : 'generic-mcq-md',
    defaultTags,
    runtimeSyncSupported: true,
  };
  return syncFromSource(customSource, existingCache, fetcher);
}
