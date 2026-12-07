import { beforeEach, describe, expect, it } from 'vitest';
import {
  createDefaultStorageState,
  exportStateJson,
  importStateJson,
  loadStorageState,
  saveStorageState,
} from '@/engine/storage';

describe('storage engine', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('saves, exports, and imports AppStorageState including profile, dailyActivity, and baselineScores', () => {
    const state = createDefaultStorageState();
    state.profile = {
      name: 'Maya',
      targetLevel: 'staff',
      targetDate: '2026-12-20',
      focusTrack: 'react-ui',
      dailyGoalQuestions: 10,
      onboardingCompleted: true,
    };
    state.baselineScores = { 'closures-scope': 68 };
    state.dailyActivity = {
      '2026-12-03': { dateKey: '2026-12-03', completedIds: ['c-1'] },
    };
    state.bookmarkedIds.push('q-1');
    state.attempts.push({
      questionId: 'c-1',
      questionType: 'coding',
      tags: ['closures-scope'],
      timestamp: 123456,
      durationSeconds: 95,
      passed: true,
      scoreRatio: 1,
      usedSolutionReveal: false,
      lastSavedCode: { '/index.js': 'export function debounce() {}' },
    });

    saveStorageState(state);
    const loaded = loadStorageState();
    expect(loaded.profile.name).toBe('Maya');
    expect(loaded.baselineScores['closures-scope']).toBe(68);
    expect(loaded.dailyActivity['2026-12-03'].completedIds).toEqual(['c-1']);

    const json = exportStateJson(loaded);
    const imported = importStateJson(json);
    expect(imported.attempts[0].lastSavedCode).toEqual({
      '/index.js': 'export function debounce() {}',
    });
    expect(imported.profile.targetLevel).toBe('staff');
  });

  it('normalizes legacy v1 backups without profile or dailyActivity gracefully', () => {
    const legacy = createDefaultStorageState();
    const legacyRaw = JSON.stringify({
      version: 1,
      attempts: [],
      tagStats: legacy.tagStats,
      bookmarkedIds: ['q-legacy'],
    });
    const imported = importStateJson(legacyRaw);
    expect(imported.bookmarkedIds).toEqual(['q-legacy']);
    expect(imported.profile.targetLevel).toBe('senior');
    expect(imported.profile.onboardingCompleted).toBe(false);
    expect(imported.dailyActivity).toEqual({});
  });

  it('rejects malformed backup JSON', () => {
    expect(() => importStateJson('{"version": 99}')).toThrow();
  });
});
