import { useCallback, useState } from 'react';
import { generateWeaknessDrillQueue } from '@/engine/telemetry';
import type {
  AppStorageState,
  CodingChallenge,
  ConceptTag,
  MCQItem,
  QuestionItem,
  TagTelemetry,
} from '@/types/schema';

export type SessionKind =
  | 'drill'
  | 'baseline'
  | 'sprint'
  | 'daily-warmup'
  | 'mock-interview';

export interface DrillSession {
  id: string;
  kind: SessionKind;
  title: string;
  size: number;
  focusTag?: ConceptTag;
  queue: QuestionItem[];
  currentIndex: number;
  completedIds: string[];
  beforeStats: Record<ConceptTag, TagTelemetry>;
  isFinished: boolean;
}

export function useDrillSession() {
  const [session, setSession] = useState<DrillSession | null>(null);

  const startQueue = useCallback(
    (
      kind: SessionKind,
      title: string,
      queue: QuestionItem[],
      effectiveStats: Record<ConceptTag, TagTelemetry>,
      focusTag?: ConceptTag
    ): QuestionItem | null => {
      if (queue.length === 0) return null;
      setSession({
        id: `${kind}-${Date.now()}`,
        kind,
        title,
        size: queue.length,
        focusTag,
        queue,
        currentIndex: 0,
        completedIds: [],
        beforeStats: effectiveStats,
        isFinished: false,
      });
      return queue[0];
    },
    []
  );

  const startDrill = useCallback(
    (
      mcqs: MCQItem[],
      challenges: CodingChallenge[],
      state: AppStorageState,
      effectiveStats: Record<ConceptTag, TagTelemetry>,
      size: 5 | 10 = 5,
      focusTag?: ConceptTag
    ): QuestionItem | null => {
      const queue = generateWeaknessDrillQueue(mcqs, challenges, state, size, focusTag);
      return startQueue(
        'drill',
        focusTag ? `Targeted Concept Drill` : `Weakness Drill`,
        queue,
        effectiveStats,
        focusTag
      );
    },
    [startQueue]
  );

  const advanceDrill = useCallback((completedQuestionId?: string): QuestionItem | null => {
    let nextQuestion: QuestionItem | null = null;
    setSession((prev) => {
      if (!prev) return null;
      const completedIds =
        completedQuestionId && !prev.completedIds.includes(completedQuestionId)
          ? [...prev.completedIds, completedQuestionId]
          : prev.completedIds;

      const nextIndex = prev.currentIndex + 1;
      if (nextIndex >= prev.queue.length) {
        return {
          ...prev,
          completedIds,
          isFinished: true,
        };
      }
      nextQuestion = prev.queue[nextIndex];
      return {
        ...prev,
        completedIds,
        currentIndex: nextIndex,
      };
    });
    return nextQuestion;
  }, []);

  const clearDrill = useCallback(() => {
    setSession(null);
  }, []);

  return {
    session,
    startQueue,
    startDrill,
    advanceDrill,
    clearDrill,
  };
}
