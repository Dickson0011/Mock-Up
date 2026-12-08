import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import bundledChallengesJson from '@/data/challenges.json';
import bundledMcqsJson from '@/data/mcqs.json';
import { GITHUB_QUESTION_SOURCES } from '@/data/sources';
import { ALL_CONCEPT_TAGS } from '@/data/taxonomy';
import {
  exportStateJson,
  importStateJson,
  loadStorageState,
  saveStorageState,
} from '@/engine/storage';
import {
  clearSyncedBankCache,
  createEmptySyncedCache,
  loadSyncedBankCache,
  mergeQuestionBanks,
  syncCustomUrl,
  syncFromSource,
} from '@/engine/sync';
import {
  calculateCalibratedReadiness,
  calculateOverallReadiness,
  calculateReadinessDelta,
  getAssessedConceptsCount,
  getEffectiveTagStats,
  getTotalAttemptsCount,
  recordAttemptInState,
} from '@/engine/telemetry';
import type {
  AppStorageState,
  AttemptRecord,
  CodingChallenge,
  ConceptTag,
  MCQItem,
  QuestionItem,
  SyncedBankCache,
  SyncSourceResult,
  TagTelemetry,
  UserProfile,
} from '@/types/schema';

interface AppStateContextValue {
  storageState: AppStorageState;
  syncedCache: SyncedBankCache;
  mcqs: MCQItem[];
  challenges: CodingChallenge[];
  allQuestions: QuestionItem[];
  questionById: Map<string, QuestionItem>;
  effectiveTagStats: Record<ConceptTag, TagTelemetry>;
  overallReadiness: number;
  calibratedReadiness: number | null;
  readinessDelta: number;
  totalAttempts: number;
  assessedConceptsCount: number;
  isSyncing: boolean;
  recordAttempt: (attempt: AttemptRecord) => void;
  toggleBookmark: (questionId: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  snapshotBaselineScores: () => void;
  exportProgress: () => void;
  importProgress: (rawJson: string) => void;
  syncSources: (sourceIds: string[]) => Promise<SyncSourceResult[]>;
  syncCustomPack: (url: string, defaultTags?: ConceptTag[]) => Promise<SyncSourceResult>;
  resetSyncedBank: () => Promise<void>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const BUNDLED_MCQS = bundledMcqsJson as unknown as MCQItem[];
const BUNDLED_CHALLENGES = bundledChallengesJson as unknown as CodingChallenge[];

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [storageState, setStorageState] = useState<AppStorageState>(() =>
    loadStorageState()
  );
  const [syncedCache, setSyncedCache] = useState<SyncedBankCache>(() =>
    createEmptySyncedCache()
  );
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    saveStorageState(storageState);
  }, [storageState]);

  useEffect(() => {
    let mounted = true;
    loadSyncedBankCache().then((loaded) => {
      if (mounted) setSyncedCache(loaded);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const mcqs = useMemo(
    () => mergeQuestionBanks(BUNDLED_MCQS, syncedCache.mcqs),
    [syncedCache.mcqs]
  );

  const challenges = useMemo(
    () => mergeQuestionBanks(BUNDLED_CHALLENGES, syncedCache.challenges),
    [syncedCache.challenges]
  );

  const allQuestions = useMemo<QuestionItem[]>(
    () => [...challenges, ...mcqs],
    [challenges, mcqs]
  );

  const questionById = useMemo(() => {
    const map = new Map<string, QuestionItem>();
    for (const q of allQuestions) {
      map.set(q.id, q);
    }
    return map;
  }, [allQuestions]);

  const effectiveTagStats = useMemo(
    () => getEffectiveTagStats(storageState.tagStats),
    [storageState.tagStats]
  );

  const overallReadiness = useMemo(
    () => calculateOverallReadiness(storageState.tagStats),
    [storageState.tagStats]
  );

  const calibratedReadiness = useMemo(
    () => calculateCalibratedReadiness(storageState.tagStats),
    [storageState.tagStats]
  );

  const readinessDelta = useMemo(
    () => calculateReadinessDelta(storageState.attempts),
    [storageState.attempts]
  );

  const totalAttempts = useMemo(
    () => getTotalAttemptsCount(storageState.tagStats),
    [storageState.tagStats]
  );

  const assessedConceptsCount = useMemo(
    () => getAssessedConceptsCount(storageState.tagStats),
    [storageState.tagStats]
  );

  const recordAttempt = useCallback((attempt: AttemptRecord) => {
    setStorageState((prev) => recordAttemptInState(prev, attempt));
  }, []);

  const toggleBookmark = useCallback((questionId: string) => {
    setStorageState((prev) => {
      const exists = prev.bookmarkedIds.includes(questionId);
      const bookmarkedIds = exists
        ? prev.bookmarkedIds.filter((id) => id !== questionId)
        : [...prev.bookmarkedIds, questionId];
      return { ...prev, bookmarkedIds };
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setStorageState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  }, []);

  const snapshotBaselineScores = useCallback(() => {
    setStorageState((prev) => {
      const nextBaseline: Partial<Record<ConceptTag, number>> = {
        ...prev.baselineScores,
      };
      for (const tag of ALL_CONCEPT_TAGS) {
        if (prev.tagStats[tag].attemptsCount > 0 && nextBaseline[tag] === undefined) {
          nextBaseline[tag] = prev.tagStats[tag].masteryScore;
        }
      }
      return {
        ...prev,
        baselineScores: nextBaseline,
      };
    });
  }, []);

  const exportProgress = useCallback(() => {
    const json = exportStateJson(storageState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateSlug = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `mock-up-progress-${dateSlug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [storageState]);

  const importProgress = useCallback((rawJson: string) => {
    const validated = importStateJson(rawJson);
    setStorageState(validated);
  }, []);

  const syncSources = useCallback(
    async (sourceIds: string[]) => {
      setIsSyncing(true);
      const results: SyncSourceResult[] = [];
      let workingCache = syncedCache;
      try {
        for (const id of sourceIds) {
          const def = GITHUB_QUESTION_SOURCES.find((s) => s.id === id);
          if (!def) continue;
          const res = await syncFromSource(def, workingCache);
          workingCache = res.cache;
          results.push(res.result);
        }
        setSyncedCache(workingCache);
        return results;
      } finally {
        setIsSyncing(false);
      }
    },
    [syncedCache]
  );

  const syncCustomPack = useCallback(
    async (url: string, defaultTags?: ConceptTag[]) => {
      setIsSyncing(true);
      try {
        const res = await syncCustomUrl(url, syncedCache, defaultTags);
        setSyncedCache(res.cache);
        return res.result;
      } finally {
        setIsSyncing(false);
      }
    },
    [syncedCache]
  );

  const resetSyncedBank = useCallback(async () => {
    const empty = await clearSyncedBankCache();
    setSyncedCache(empty);
  }, []);

  const value: AppStateContextValue = {
    storageState,
    syncedCache,
    mcqs,
    challenges,
    allQuestions,
    questionById,
    effectiveTagStats,
    overallReadiness,
    calibratedReadiness,
    readinessDelta,
    totalAttempts,
    assessedConceptsCount,
    isSyncing,
    recordAttempt,
    toggleBookmark,
    updateProfile,
    snapshotBaselineScores,
    exportProgress,
    importProgress,
    syncSources,
    syncCustomPack,
    resetSyncedBank,
  };

  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return ctx;
}
