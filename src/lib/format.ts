import type { Difficulty } from '@/types/schema';

export function formatDurationClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeTime(timestamp: number | null, now = Date.now()): string {
  if (timestamp === null) return 'Untested';
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function getMasteryTone(score: number): 'pass' | 'signal' | 'fail' {
  if (score >= 75) return 'pass';
  if (score >= 50) return 'signal';
  return 'fail';
}

export function getMasteryBarClass(score: number): string {
  if (score >= 75) return 'bg-emerald-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function getMasteryTextClass(score: number): string {
  if (score >= 75) return 'text-emerald-400';
  if (score >= 50) return 'text-amber-400';
  return 'text-rose-400';
}

export function getDifficultyTone(
  difficulty: Difficulty
): 'pass' | 'signal' | 'fail' {
  if (difficulty === 'easy') return 'pass';
  if (difficulty === 'medium') return 'signal';
  return 'fail';
}

export function formatDifficultyLabel(difficulty: Difficulty): string {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}
