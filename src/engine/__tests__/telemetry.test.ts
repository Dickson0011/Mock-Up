import { describe, expect, it } from 'vitest';
import { ALL_CONCEPT_TAGS, createInitialTagStats } from '@/data/taxonomy';
import { createDefaultStorageState, getLocalDateKey } from '@/engine/storage';
import {
  applyTimeDecay,
  buildDailyPlan,
  calculateCalibratedReadiness,
  calculateOverallReadiness,
  computeCodingAttemptScore,
  computeMCQAttemptScore,
  generateBaselineDiagnosticQueue,
  generateWeaknessDrillQueue,
  recordAttemptInState,
  updateMasteryEMA,
} from '@/engine/telemetry';
import type { AppStorageState, CodingChallenge, MCQItem } from '@/types/schema';

function makeMcq(
  id: string,
  tags: MCQItem['tags'],
  difficulty: MCQItem['difficulty'] = 'medium'
): MCQItem {
  return {
    id,
    type: 'mcq',
    title: `MCQ ${id}`,
    difficulty,
    tags,
    targetSeconds: 90,
    promptMarkdown: 'Prompt',
    options: ['A', 'B', 'C', 'D'],
    correctIndex: 0,
    explanationMarkdown: 'Explanation',
    studyResources: [],
  };
}

function makeCoding(
  id: string,
  tags: CodingChallenge['tags'],
  difficulty: CodingChallenge['difficulty'] = 'medium'
): CodingChallenge {
  return {
    id,
    type: 'coding',
    subtype: 'js-utility',
    title: `Coding ${id}`,
    difficulty,
    tags,
    targetMinutes: 15,
    promptMarkdown: 'Implement helper',
    requirements: ['Works'],
    template: 'vanilla',
    starterFiles: { '/index.js': 'export default function() {}' },
    testFile: { path: '/index.test.js', code: 'test("ok", () => {})' },
    solutionFiles: { '/index.js': 'export default function() { return true; }' },
    explanationMarkdown: 'Explanation',
    complexityNotes: 'O(1)',
    studyResources: [],
  };
}

describe('telemetry engine', () => {
  it('scores MCQs with overtime penalty', () => {
    expect(computeMCQAttemptScore(true, 45, 90)).toBe(1.0);
    expect(computeMCQAttemptScore(true, 90, 90)).toBe(1.0);
    expect(computeMCQAttemptScore(true, 91, 90)).toBe(0.85);
    expect(computeMCQAttemptScore(false, 20, 90)).toBe(0.0);
  });

  it('scores coding challenges with reveal penalty', () => {
    expect(computeCodingAttemptScore(5, 5, false)).toBe(1.0);
    expect(computeCodingAttemptScore(3, 5, false)).toBe(0.6);
    expect(computeCodingAttemptScore(5, 5, true)).toBe(0.5);
    expect(computeCodingAttemptScore(0, 0, false)).toBe(0.0);
  });

  it('updates EMA mastery score with alpha 0.35 and clamps 0..100', () => {
    expect(updateMasteryEMA(50, 1.0)).toBe(68);
    expect(updateMasteryEMA(50, 0.0)).toBe(33);
    expect(updateMasteryEMA(100, 1.0)).toBe(100);
    expect(updateMasteryEMA(0, 0.0)).toBe(0);
  });

  it('applies -2 per 7 days time decay floored at 40', () => {
    const now = 1_700_000_000_000;
    const day = 1000 * 60 * 60 * 24;
    expect(applyTimeDecay(80, null, now)).toBe(80);
    expect(applyTimeDecay(80, now - 6 * day, now)).toBe(80);
    expect(applyTimeDecay(80, now - 7 * day, now)).toBe(78);
    expect(applyTimeDecay(80, now - 21 * day, now)).toBe(74);
    expect(applyTimeDecay(42, now - 35 * day, now)).toBe(40);
    expect(applyTimeDecay(28, now - 35 * day, now)).toBe(28);
  });

  it('returns null calibrated readiness at cold start and snapshots baseline on first attempt', () => {
    const initial = createDefaultStorageState();
    expect(calculateCalibratedReadiness(initial.tagStats)).toBeNull();

    const ts = 1_700_000_000_000;
    const next = recordAttemptInState(initial, {
      questionId: 'q1',
      questionType: 'mcq',
      tags: ['closures-scope', 'event-loop-async'],
      timestamp: ts,
      durationSeconds: 30,
      passed: true,
      scoreRatio: 1.0,
      usedSolutionReveal: false,
    });

    expect(next.tagStats['closures-scope'].masteryScore).toBe(68);
    expect(next.baselineScores['closures-scope']).toBe(68);
    expect(next.dailyActivity[getLocalDateKey(ts)]?.completedIds).toContain('q1');
    expect(calculateCalibratedReadiness(next.tagStats, ts)).toBe(68);
    expect(calculateOverallReadiness(next.tagStats, ts)).toBeGreaterThan(50);
  });

  it('generates a 9-question baseline diagnostic (1 per pillar) weighted by profile', () => {
    const state = createDefaultStorageState();
    state.profile.targetLevel = 'staff';

    const mcqs: MCQItem[] = ALL_CONCEPT_TAGS.flatMap((tag, i) => [
      makeMcq(`easy-${i}`, [tag], 'easy'),
      makeMcq(`hard-${i}`, [tag], 'hard'),
    ]);

    const queue = generateBaselineDiagnosticQueue(mcqs, state);
    expect(queue).toHaveLength(9);
    expect(queue.every((q) => q.difficulty === 'hard')).toBe(true);
  });

  it('builds a 3-step daily plan and checks off steps completed today', () => {
    const now = Date.now();
    let state = createDefaultStorageState();
    state = recordAttemptInState(state, {
      questionId: 'missed-q',
      questionType: 'mcq',
      tags: ['css-layout-cascade'],
      timestamp: now - 86400000,
      durationSeconds: 40,
      passed: false,
      scoreRatio: 0,
      usedSolutionReveal: false,
    });

    const mcqs = [
      makeMcq('css-1', ['css-layout-cascade']),
      makeMcq('css-2', ['css-layout-cascade']),
      makeMcq('css-3', ['css-layout-cascade']),
      makeMcq('missed-q', ['css-layout-cascade']),
    ];
    const challenges = [makeCoding('c-css', ['css-layout-cascade'])];

    const planBefore = buildDailyPlan(mcqs, challenges, state, now);
    expect(planBefore).toHaveLength(3);
    expect(planBefore[0].questions).toHaveLength(3);
    expect(planBefore[1].questions[0].id).toBe('c-css');
    expect(planBefore[2].questions[0].id).toBe('missed-q');
    expect(planBefore[1].completed).toBe(false);

    // Complete c-css today
    state = recordAttemptInState(state, {
      questionId: 'c-css',
      questionType: 'coding',
      tags: ['css-layout-cascade'],
      timestamp: now,
      durationSeconds: 200,
      passed: true,
      scoreRatio: 1,
      usedSolutionReveal: false,
    });

    const planAfter = buildDailyPlan(mcqs, challenges, state, now);
    expect(planAfter[1].completed).toBe(true);
  });

  it('generates a 70/30 weakness drill queue prioritizing weak concepts', () => {
    const state: AppStorageState = {
      ...createDefaultStorageState(),
      attempts: [
        {
          questionId: 'c-weak',
          questionType: 'coding',
          tags: ['css-layout-cascade'],
          timestamp: 1000,
          durationSeconds: 120,
          passed: false,
          scoreRatio: 0,
          usedSolutionReveal: false,
        },
      ],
      tagStats: {
        ...createInitialTagStats(),
        'css-layout-cascade': {
          tag: 'css-layout-cascade',
          label: 'CSS Layout & Cascade',
          masteryScore: 30,
          attemptsCount: 2,
          passedCount: 0,
          lastPracticedAt: 1000,
        },
      },
    };

    const mcqs = [
      makeMcq('m1', ['css-layout-cascade']),
      makeMcq('m2', ['closures-scope']),
      makeMcq('m3', ['dom-events']),
      makeMcq('m4', ['web-accessibility']),
    ];
    const challenges = [
      makeCoding('c-weak', ['css-layout-cascade']),
      makeCoding('c2', ['closures-scope']),
      makeCoding('c3', ['event-loop-async']),
      makeCoding('c4', ['react-hooks-state']),
      makeCoding('c5', ['dom-events']),
      makeCoding('c6', ['prototypes-this']),
      makeCoding('c7', ['js-builtins-polyfills']),
      makeCoding('c8', ['web-accessibility']),
    ];

    const queue10 = generateWeaknessDrillQueue(mcqs, challenges, state, 10, undefined, 2000);
    expect(queue10).toHaveLength(10);
    expect(queue10.filter((q) => q.type === 'coding')).toHaveLength(7);
    expect(queue10.filter((q) => q.type === 'mcq')).toHaveLength(3);
    expect(queue10[0].id).toBe('c-weak');
  });
});
