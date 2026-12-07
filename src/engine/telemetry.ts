import { ALL_CONCEPT_TAGS, createInitialTagStats } from '@/data/taxonomy';
import { createDefaultUserProfile, getLocalDateKey } from '@/engine/storage';
import type {
  AppStorageState,
  AttemptRecord,
  CodingChallenge,
  ConceptTag,
  MCQItem,
  QuestionItem,
  TagTelemetry,
  UserProfile,
} from '@/types/schema';

const EMA_ALPHA = 0.35;
const MS_PER_DAY = 1000 * 60 * 60 * 24;
const DECAY_POINTS_PER_WEEK = 2;
const DECAY_FLOOR = 40;

const REACT_UI_TAGS = new Set<ConceptTag>([
  'react-hooks-state',
  'react-rendering-perf',
  'dom-events',
  'css-layout-cascade',
  'web-accessibility',
]);

const JS_INTERNALS_TAGS = new Set<ConceptTag>([
  'closures-scope',
  'event-loop-async',
  'prototypes-this',
  'js-builtins-polyfills',
]);

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function computeMCQAttemptScore(
  passed: boolean,
  durationSeconds: number,
  targetSeconds: number
): number {
  if (!passed) return 0.0;
  return durationSeconds > targetSeconds ? 0.85 : 1.0;
}

export function computeCodingAttemptScore(
  passedTests: number,
  totalTests: number,
  usedSolutionReveal: boolean
): number {
  if (totalTests <= 0) return 0.0;
  const ratio = clamp(passedTests / totalTests, 0, 1);
  return usedSolutionReveal ? ratio * 0.5 : ratio;
}

export function updateMasteryEMA(oldScore: number, attemptScore: number): number {
  const next = oldScore * (1 - EMA_ALPHA) + attemptScore * 100 * EMA_ALPHA;
  return clamp(Math.round(next), 0, 100);
}

export function applyTimeDecay(
  score: number,
  lastPracticedAt: number | null,
  now = Date.now()
): number {
  if (lastPracticedAt === null) return score;
  const elapsedDays = Math.max(0, Math.floor((now - lastPracticedAt) / MS_PER_DAY));
  const weeksUnpracticed = Math.floor(elapsedDays / 7);
  if (weeksUnpracticed <= 0 || score <= DECAY_FLOOR) return score;
  return Math.max(DECAY_FLOOR, score - weeksUnpracticed * DECAY_POINTS_PER_WEEK);
}

export function getEffectiveTagStats(
  tagStats: Record<ConceptTag, TagTelemetry>,
  now = Date.now()
): Record<ConceptTag, TagTelemetry> {
  const base = createInitialTagStats();
  for (const tag of ALL_CONCEPT_TAGS) {
    const current = tagStats[tag] ?? base[tag];
    base[tag] = {
      ...current,
      masteryScore: applyTimeDecay(current.masteryScore, current.lastPracticedAt, now),
    };
  }
  return base;
}

export function getAssessedConceptsCount(
  tagStats: Record<ConceptTag, TagTelemetry>
): number {
  return ALL_CONCEPT_TAGS.filter((tag) => (tagStats[tag]?.attemptsCount ?? 0) > 0).length;
}

export function getTotalAttemptsCount(
  tagStats: Record<ConceptTag, TagTelemetry>
): number {
  return ALL_CONCEPT_TAGS.reduce(
    (sum, tag) => sum + (tagStats[tag]?.attemptsCount ?? 0),
    0
  );
}

export function recordAttemptInState(
  state: AppStorageState,
  attempt: AttemptRecord
): AppStorageState {
  const nextAttempts = [...state.attempts, attempt];
  const nextTagStats: Record<ConceptTag, TagTelemetry> = { ...state.tagStats };
  const nextBaseline: Partial<Record<ConceptTag, number>> = {
    ...(state.baselineScores ?? {}),
  };

  for (const tag of attempt.tags) {
    const prev = nextTagStats[tag] ?? createInitialTagStats()[tag];
    const decayedScore = applyTimeDecay(prev.masteryScore, prev.lastPracticedAt, attempt.timestamp);
    const updatedMastery = updateMasteryEMA(decayedScore, attempt.scoreRatio);
    nextTagStats[tag] = {
      ...prev,
      masteryScore: updatedMastery,
      attemptsCount: prev.attemptsCount + 1,
      passedCount: prev.passedCount + (attempt.passed ? 1 : 0),
      lastPracticedAt: attempt.timestamp,
    };

    if (prev.attemptsCount === 0 && nextBaseline[tag] === undefined) {
      nextBaseline[tag] = updatedMastery;
    }
  }

  const dateKey = getLocalDateKey(attempt.timestamp);
  const existingDay = state.dailyActivity?.[dateKey];
  const completedIds = existingDay?.completedIds ?? [];
  const nextCompletedIds = completedIds.includes(attempt.questionId)
    ? completedIds
    : [...completedIds, attempt.questionId];

  return {
    ...state,
    attempts: nextAttempts,
    tagStats: nextTagStats,
    baselineScores: nextBaseline,
    dailyActivity: {
      ...(state.dailyActivity ?? {}),
      [dateKey]: {
        dateKey,
        completedIds: nextCompletedIds,
      },
    },
  };
}

export function calculateOverallReadiness(
  tagStats: Record<ConceptTag, TagTelemetry>,
  now = Date.now()
): number {
  const effective = getEffectiveTagStats(tagStats, now);
  const total = ALL_CONCEPT_TAGS.reduce((sum, tag) => sum + effective[tag].masteryScore, 0);
  return Math.round(total / ALL_CONCEPT_TAGS.length);
}

/**
 * Returns null when 0 attempts have been recorded (cold start / uncalibrated),
 * otherwise averages mastery across assessed concept pillars.
 */
export function calculateCalibratedReadiness(
  tagStats: Record<ConceptTag, TagTelemetry>,
  now = Date.now()
): number | null {
  const effective = getEffectiveTagStats(tagStats, now);
  const assessed = ALL_CONCEPT_TAGS.filter((tag) => effective[tag].attemptsCount > 0);
  if (assessed.length === 0) return null;
  const total = assessed.reduce((sum, tag) => sum + effective[tag].masteryScore, 0);
  return Math.round(total / assessed.length);
}

/**
 * Calculates readiness change from recent attempts (last 5 vs prior baseline).
 */
export function calculateReadinessDelta(
  attempts: AttemptRecord[],
  now = Date.now()
): number {
  if (attempts.length === 0) return 0;
  const windowSize = Math.min(5, attempts.length);
  const olderAttempts = attempts.slice(0, attempts.length - windowSize);
  if (olderAttempts.length === 0) return 0;

  let baselineState: AppStorageState = {
    version: 1,
    attempts: [],
    tagStats: createInitialTagStats(),
    bookmarkedIds: [],
    profile: createDefaultUserProfile(),
    dailyActivity: {},
    baselineScores: {},
  };

  for (const a of olderAttempts) {
    baselineState = recordAttemptInState(baselineState, a);
  }
  let currentState = baselineState;
  for (const a of attempts.slice(attempts.length - windowSize)) {
    currentState = recordAttemptInState(currentState, a);
  }

  const before = calculateCalibratedReadiness(baselineState.tagStats, now);
  const after = calculateCalibratedReadiness(currentState.tagStats, now);
  if (before === null || after === null) return 0;
  return after - before;
}

export type QuestionStatus = 'unsolved' | 'needs-review' | 'mastered';

export function getQuestionStatus(
  questionId: string,
  attempts: AttemptRecord[]
): QuestionStatus {
  const matching = attempts.filter((a) => a.questionId === questionId);
  if (matching.length === 0) return 'unsolved';
  const latest = matching[matching.length - 1];
  if (latest.passed && !latest.usedSolutionReveal) return 'mastered';
  return 'needs-review';
}

export function getLatestAttempt(
  questionId: string,
  attempts: AttemptRecord[]
): AttemptRecord | undefined {
  for (let i = attempts.length - 1; i >= 0; i--) {
    if (attempts[i].questionId === questionId) return attempts[i];
  }
  return undefined;
}

export function scoreProfileFit(
  item: QuestionItem,
  profile?: UserProfile
): number {
  if (!profile) return 0;
  let bonus = 0;

  if (profile.targetLevel === 'staff') {
    if (item.difficulty === 'hard') bonus += 45;
    else if (item.difficulty === 'medium') bonus += 25;
  } else if (profile.targetLevel === 'senior') {
    if (item.difficulty === 'medium') bonus += 35;
    else if (item.difficulty === 'hard') bonus += 25;
  } else {
    // mid
    if (item.difficulty === 'easy') bonus += 30;
    else if (item.difficulty === 'medium') bonus += 25;
  }

  if (profile.focusTrack === 'react-ui') {
    if (item.tags.some((t) => REACT_UI_TAGS.has(t))) bonus += 35;
  } else if (profile.focusTrack === 'js-internals') {
    if (item.tags.some((t) => JS_INTERNALS_TAGS.has(t))) bonus += 35;
  }

  return bonus;
}

/**
 * Generates a 9-question Baseline Diagnostic queue (1 targeted MCQ per ConceptTag)
 * weighted to the user's targetLevel and focusTrack.
 */
export function generateBaselineDiagnosticQueue(
  mcqs: MCQItem[],
  state: AppStorageState
): MCQItem[] {
  const selectedIds = new Set<string>();
  const queue: MCQItem[] = [];

  for (const tag of ALL_CONCEPT_TAGS) {
    const candidates = mcqs
      .filter((m) => m.tags.includes(tag) && !selectedIds.has(m.id))
      .sort((a, b) => {
        const statusA = getQuestionStatus(a.id, state.attempts) === 'unsolved' ? 100 : 0;
        const statusB = getQuestionStatus(b.id, state.attempts) === 'unsolved' ? 100 : 0;
        const fitA = scoreProfileFit(a, state.profile);
        const fitB = scoreProfileFit(b, state.profile);
        return statusB + fitB - (statusA + fitA);
      });

    if (candidates.length > 0) {
      selectedIds.add(candidates[0].id);
      queue.push(candidates[0]);
    }
  }

  return queue;
}

/**
 * Generates a 5- or 10-question MCQ sprint weighted by profile & unseen status.
 */
export function generateMCQSprintQueue(
  mcqs: MCQItem[],
  state: AppStorageState,
  size: 5 | 10,
  focusTag?: ConceptTag
): MCQItem[] {
  const pool = focusTag ? mcqs.filter((m) => m.tags.includes(focusTag)) : mcqs;
  return [...pool]
    .sort((a, b) => {
      const stA = getQuestionStatus(a.id, state.attempts);
      const stB = getQuestionStatus(b.id, state.attempts);
      const statusWeight = (st: QuestionStatus) =>
        st === 'needs-review' ? 120 : st === 'unsolved' ? 90 : 0;
      return (
        statusWeight(stB) +
        scoreProfileFit(b, state.profile) -
        (statusWeight(stA) + scoreProfileFit(a, state.profile))
      );
    })
    .slice(0, size);
}

/**
 * Generates a 30-minute Timed Mixed Mock Interview (2 coding builds + 4 MCQs)
 * prioritizing least-recently-practiced pillars and senior/staff difficulty.
 */
export function generateMockInterviewQueue(
  mcqs: MCQItem[],
  challenges: CodingChallenge[],
  state: AppStorageState,
  now = Date.now()
): QuestionItem[] {
  const effectiveTags = getEffectiveTagStats(state.tagStats, now);

  const stalenessBonus = (item: QuestionItem): number => {
    const oldestPractice = Math.min(
      ...item.tags.map((t) => effectiveTags[t].lastPracticedAt ?? 0)
    );
    const daysStale =
      oldestPractice === 0 ? 60 : Math.floor((now - oldestPractice) / MS_PER_DAY);
    const status = getQuestionStatus(item.id, state.attempts);
    const unseenBonus = status === 'unsolved' ? 80 : status === 'needs-review' ? 60 : 0;
    return daysStale * 2 + unseenBonus + scoreProfileFit(item, state.profile);
  };

  const pickedCoding = [...challenges]
    .sort((a, b) => stalenessBonus(b) - stalenessBonus(a))
    .slice(0, 2);
  const pickedMcqs = [...mcqs]
    .sort((a, b) => stalenessBonus(b) - stalenessBonus(a))
    .slice(0, 4);

  return [
    ...pickedMcqs.slice(0, 2),
    ...pickedCoding.slice(0, 1),
    ...pickedMcqs.slice(2, 4),
    ...pickedCoding.slice(1, 2),
  ];
}

export interface DailyPlanStep {
  id: 'warmup-mcqs' | 'hands-on-build' | 'redemption-review';
  title: string;
  description: string;
  targetTag?: ConceptTag;
  questions: QuestionItem[];
  completed: boolean;
}

export function buildDailyPlan(
  mcqs: MCQItem[],
  challenges: CodingChallenge[],
  state: AppStorageState,
  now = Date.now()
): DailyPlanStep[] {
  const effectiveTags = getEffectiveTagStats(state.tagStats, now);
  const todayKey = getLocalDateKey(now);
  const completedToday = new Set(state.dailyActivity?.[todayKey]?.completedIds ?? []);

  // Lowest-scoring assessed concept (or lowest overall if none assessed)
  const assessedTags = ALL_CONCEPT_TAGS.filter(
    (t) => effectiveTags[t].attemptsCount > 0
  ).sort((a, b) => effectiveTags[a].masteryScore - effectiveTags[b].masteryScore);
  const lowestTag = assessedTags[0] ?? ALL_CONCEPT_TAGS[0];

  // Step 1: 3 Warmup MCQs from lowest-scoring concept
  const warmupMcqs = [...mcqs]
    .filter((m) => m.tags.includes(lowestTag))
    .sort((a, b) => {
      const aDone = getQuestionStatus(a.id, state.attempts) === 'mastered' ? 0 : 100;
      const bDone = getQuestionStatus(b.id, state.attempts) === 'mastered' ? 0 : 100;
      return (
        bDone +
        scoreProfileFit(b, state.profile) -
        (aDone + scoreProfileFit(a, state.profile))
      );
    })
    .slice(0, 3);

  // Step 2: 1 unsolved coding challenge matching weak (< 75%) or untested concept
  const weakOrUntested = new Set(
    ALL_CONCEPT_TAGS.filter(
      (t) => effectiveTags[t].attemptsCount === 0 || effectiveTags[t].masteryScore < 75
    )
  );
  const codingCandidates = [...challenges]
    .filter((c) => getQuestionStatus(c.id, state.attempts) !== 'mastered')
    .sort((a, b) => {
      const aMatch = a.tags.some((t) => weakOrUntested.has(t)) ? 100 : 0;
      const bMatch = b.tags.some((t) => weakOrUntested.has(t)) ? 100 : 0;
      return (
        bMatch +
        scoreProfileFit(b, state.profile) -
        (aMatch + scoreProfileFit(a, state.profile))
      );
    });
  const handsOnBuild = codingCandidates[0] ?? challenges[0];

  // Step 3: 1 previously missed or assisted question (or untested concept question)
  const needsReviewPool = [...mcqs, ...challenges].filter(
    (q) =>
      q.id !== handsOnBuild?.id &&
      !warmupMcqs.some((w) => w.id === q.id) &&
      getQuestionStatus(q.id, state.attempts) === 'needs-review'
  );
  const untestedTags = new Set(
    ALL_CONCEPT_TAGS.filter((t) => effectiveTags[t].attemptsCount === 0)
  );
  const untestedPool = [...mcqs, ...challenges].filter(
    (q) =>
      q.id !== handsOnBuild?.id &&
      !warmupMcqs.some((w) => w.id === q.id) &&
      q.tags.some((t) => untestedTags.has(t))
  );
  const redemptionItem = needsReviewPool[0] ?? untestedPool[0] ?? mcqs[0];

  return [
    {
      id: 'warmup-mcqs',
      title: 'Warmup MCQs',
      description: `3 output-prediction MCQs targeting ${effectiveTags[lowestTag].label}`,
      targetTag: lowestTag,
      questions: warmupMcqs,
      completed:
        warmupMcqs.length > 0 &&
        warmupMcqs.every((q) => completedToday.has(q.id)),
    },
    {
      id: 'hands-on-build',
      title: 'Hands-on Build',
      description: handsOnBuild
        ? `${handsOnBuild.title} (${handsOnBuild.subtype === 'js-utility' ? 'JS Utility' : 'UI Component'})`
        : '1 coding build matching a weak or untested concept',
      targetTag: handsOnBuild?.tags[0],
      questions: handsOnBuild ? [handsOnBuild] : [],
      completed: handsOnBuild ? completedToday.has(handsOnBuild.id) : false,
    },
    {
      id: 'redemption-review',
      title: needsReviewPool.length > 0 ? 'Redemption Review' : 'Untested Pillar Check',
      description: redemptionItem
        ? `${redemptionItem.title} — ${needsReviewPool.length > 0 ? 're-test cleanly' : 'explore an untested pillar'}`
        : 'Re-test a prior miss cleanly',
      targetTag: redemptionItem?.tags[0],
      questions: redemptionItem ? [redemptionItem] : [],
      completed: redemptionItem ? completedToday.has(redemptionItem.id) : false,
    },
  ];
}

/**
 * Generates an adaptive 5- or 10-question weakness drill queue (70% coding / 30% MCQ)
 * prioritized by weak concepts (< 65), previously failed/assisted items, untested tags,
 * and user Prep Profile weighting.
 */
export function generateWeaknessDrillQueue(
  mcqs: MCQItem[],
  challenges: CodingChallenge[],
  state: AppStorageState,
  size: 5 | 10 = 5,
  focusTag?: ConceptTag,
  now = Date.now()
): QuestionItem[] {
  const effectiveTags = getEffectiveTagStats(state.tagStats, now);

  const scoreQuestionPriority = (item: QuestionItem): number => {
    const tagMatchBonus = focusTag
      ? item.tags.includes(focusTag)
        ? 1000
        : -500
      : 0;

    const lowestTagScore = Math.min(...item.tags.map((t) => effectiveTags[t].masteryScore));
    const hasAssessedWeakTag = item.tags.some(
      (t) => effectiveTags[t].attemptsCount > 0 && effectiveTags[t].masteryScore < 65
    );
    const hasUntestedTag = item.tags.some((t) => effectiveTags[t].attemptsCount === 0);
    const status = getQuestionStatus(item.id, state.attempts);
    const latest = getLatestAttempt(item.id, state.attempts);

    let tierScore = 0;
    if (hasAssessedWeakTag || lowestTagScore < 65) {
      tierScore += 400 + (65 - lowestTagScore) * 3;
    }
    if (status === 'needs-review') {
      tierScore += 250;
    }
    if (status === 'unsolved' && hasUntestedTag) {
      tierScore += 150;
    } else if (status === 'unsolved') {
      tierScore += 80;
    } else if (status === 'mastered') {
      const ageDays = latest ? Math.floor((now - latest.timestamp) / MS_PER_DAY) : 0;
      tierScore += Math.min(40, ageDays);
    }

    return tagMatchBonus + tierScore + scoreProfileFit(item, state.profile);
  };

  const sortedCoding = [...challenges].sort(
    (a, b) => scoreQuestionPriority(b) - scoreQuestionPriority(a)
  );
  const sortedMcqs = [...mcqs].sort(
    (a, b) => scoreQuestionPriority(b) - scoreQuestionPriority(a)
  );

  const desiredCodingCount = Math.min(Math.round(size * 0.7), sortedCoding.length);
  const desiredMcqCount = Math.min(size - desiredCodingCount, sortedMcqs.length);

  const selectedCoding = sortedCoding.slice(0, desiredCodingCount);
  const selectedMcqs = sortedMcqs.slice(0, desiredMcqCount);

  const combined: QuestionItem[] = [...selectedCoding, ...selectedMcqs];
  if (combined.length < size) {
    const remainingPool = [
      ...sortedCoding.slice(selectedCoding.length),
      ...sortedMcqs.slice(selectedMcqs.length),
    ].sort((a, b) => scoreQuestionPriority(b) - scoreQuestionPriority(a));
    combined.push(...remainingPool.slice(0, size - combined.length));
  }

  const codingQueue = combined.filter((q) => q.type === 'coding');
  const mcqQueue = combined.filter((q) => q.type === 'mcq');
  const interleaved: QuestionItem[] = [];
  let ci = 0;
  let mi = 0;

  while (ci < codingQueue.length || mi < mcqQueue.length) {
    if (ci < codingQueue.length) interleaved.push(codingQueue[ci++]);
    if (ci < codingQueue.length) interleaved.push(codingQueue[ci++]);
    if (mi < mcqQueue.length) interleaved.push(mcqQueue[mi++]);
  }

  return interleaved.slice(0, size);
}
