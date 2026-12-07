import { ALL_CONCEPT_TAGS, createInitialTagStats } from '@/data/taxonomy';
import type {
  AppStorageState,
  AttemptRecord,
  ConceptTag,
  DailyProgress,
  TagTelemetry,
  UserProfile,
} from '@/types/schema';

export const STORAGE_KEY = 'feforge_app_state_v1';

export function createDefaultUserProfile(): UserProfile {
  return {
    name: '',
    targetLevel: 'senior',
    targetDate: null,
    focusTrack: 'balanced',
    dailyGoalQuestions: 5,
    onboardingCompleted: false,
  };
}

export function getLocalDateKey(timestamp = Date.now()): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysUntilDate(isoDate: string | null, now = Date.now()): number | null {
  if (!isoDate) return null;
  const targetMs = new Date(`${isoDate}T23:59:59`).getTime();
  if (Number.isNaN(targetMs)) return null;
  const diffDays = Math.ceil((targetMs - now) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function calculateStreakDays(
  dailyActivity: Record<string, DailyProgress>,
  now = Date.now()
): number {
  let streak = 0;
  const oneDayMs = 1000 * 60 * 60 * 24;
  const todayKey = getLocalDateKey(now);
  const hasToday = (dailyActivity[todayKey]?.completedIds.length ?? 0) > 0;

  let cursor = hasToday ? now : now - oneDayMs;
  while (true) {
    const key = getLocalDateKey(cursor);
    if ((dailyActivity[key]?.completedIds.length ?? 0) > 0) {
      streak += 1;
      cursor -= oneDayMs;
    } else {
      break;
    }
  }
  return streak;
}

export function createDefaultStorageState(): AppStorageState {
  return {
    version: 1,
    attempts: [],
    tagStats: createInitialTagStats(),
    bookmarkedIds: [],
    profile: createDefaultUserProfile(),
    dailyActivity: {},
    baselineScores: {},
  };
}

function isValidAttemptRecord(item: unknown): item is AttemptRecord {
  if (!item || typeof item !== 'object') return false;
  const a = item as Partial<AttemptRecord>;
  return (
    typeof a.questionId === 'string' &&
    (a.questionType === 'mcq' || a.questionType === 'coding') &&
    Array.isArray(a.tags) &&
    typeof a.timestamp === 'number' &&
    typeof a.durationSeconds === 'number' &&
    typeof a.passed === 'boolean' &&
    typeof a.scoreRatio === 'number' &&
    typeof a.usedSolutionReveal === 'boolean'
  );
}

function normalizeUserProfile(raw: unknown): UserProfile {
  const defaults = createDefaultUserProfile();
  if (!raw || typeof raw !== 'object') return defaults;
  const p = raw as Partial<UserProfile>;
  return {
    name: typeof p.name === 'string' ? p.name.slice(0, 60) : defaults.name,
    targetLevel:
      p.targetLevel === 'mid' || p.targetLevel === 'senior' || p.targetLevel === 'staff'
        ? p.targetLevel
        : defaults.targetLevel,
    targetDate: typeof p.targetDate === 'string' && p.targetDate ? p.targetDate : null,
    focusTrack:
      p.focusTrack === 'balanced' || p.focusTrack === 'react-ui' || p.focusTrack === 'js-internals'
        ? p.focusTrack
        : defaults.focusTrack,
    dailyGoalQuestions:
      typeof p.dailyGoalQuestions === 'number' && p.dailyGoalQuestions > 0
        ? p.dailyGoalQuestions
        : defaults.dailyGoalQuestions,
    onboardingCompleted: Boolean(p.onboardingCompleted),
  };
}

export function normalizeStorageState(raw: unknown): AppStorageState {
  const defaults = createDefaultStorageState();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Partial<AppStorageState>;
  if (obj.version !== 1) return defaults;

  const attempts = Array.isArray(obj.attempts)
    ? obj.attempts.filter(isValidAttemptRecord)
    : [];

  const tagStats: Record<ConceptTag, TagTelemetry> = { ...defaults.tagStats };
  if (obj.tagStats && typeof obj.tagStats === 'object') {
    for (const tag of ALL_CONCEPT_TAGS) {
      const candidate = obj.tagStats[tag];
      if (
        candidate &&
        typeof candidate.masteryScore === 'number' &&
        typeof candidate.attemptsCount === 'number' &&
        typeof candidate.passedCount === 'number'
      ) {
        tagStats[tag] = {
          tag,
          label: defaults.tagStats[tag].label,
          masteryScore: Math.min(100, Math.max(0, candidate.masteryScore)),
          attemptsCount: Math.max(0, candidate.attemptsCount),
          passedCount: Math.max(0, candidate.passedCount),
          lastPracticedAt:
            typeof candidate.lastPracticedAt === 'number' ? candidate.lastPracticedAt : null,
        };
      }
    }
  }

  const bookmarkedIds = Array.isArray(obj.bookmarkedIds)
    ? Array.from(new Set(obj.bookmarkedIds.filter((id): id is string => typeof id === 'string')))
    : [];

  const profile = normalizeUserProfile(obj.profile);

  const dailyActivity: Record<string, DailyProgress> = {};
  if (obj.dailyActivity && typeof obj.dailyActivity === 'object') {
    for (const [dateKey, entry] of Object.entries(obj.dailyActivity)) {
      if (
        entry &&
        typeof entry === 'object' &&
        Array.isArray((entry as DailyProgress).completedIds)
      ) {
        dailyActivity[dateKey] = {
          dateKey,
          completedIds: Array.from(
            new Set(
              (entry as DailyProgress).completedIds.filter(
                (id): id is string => typeof id === 'string'
              )
            )
          ),
        };
      }
    }
  }

  const baselineScores: Partial<Record<ConceptTag, number>> = {};
  if (obj.baselineScores && typeof obj.baselineScores === 'object') {
    for (const tag of ALL_CONCEPT_TAGS) {
      const val = obj.baselineScores[tag];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        baselineScores[tag] = Math.min(100, Math.max(0, Math.round(val)));
      }
    }
  }

  return {
    version: 1,
    attempts,
    tagStats,
    bookmarkedIds,
    profile,
    dailyActivity,
    baselineScores,
  };
}

export function loadStorageState(): AppStorageState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultStorageState();
    return normalizeStorageState(JSON.parse(raw));
  } catch {
    return createDefaultStorageState();
  }
}

export function saveStorageState(state: AppStorageState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or private-mode errors gracefully
  }
}

export function exportStateJson(state: AppStorageState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(rawJson: string): AppStorageState {
  const parsed = JSON.parse(rawJson) as Partial<AppStorageState>;
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
    throw new Error('Invalid FE//Forge backup format: expected version 1 JSON.');
  }
  if (!Array.isArray(parsed.attempts) || !parsed.tagStats) {
    throw new Error('Invalid FE//Forge backup: missing attempts or tagStats.');
  }
  return normalizeStorageState(parsed);
}

export function getSavedCodeForChallenge(
  state: AppStorageState,
  challengeId: string
): Record<string, string> | undefined {
  for (let i = state.attempts.length - 1; i >= 0; i--) {
    const attempt = state.attempts[i];
    if (attempt.questionId === challengeId && attempt.lastSavedCode) {
      return attempt.lastSavedCode;
    }
  }
  return undefined;
}
