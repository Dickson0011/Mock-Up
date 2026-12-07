import { useEffect, useState } from 'react';
import { Calendar, Target, User } from 'lucide-react';
import { Button, Dialog, DialogContent } from '@/components/ui/primitives';
import { getLocalDateKey } from '@/engine/storage';
import { useAppState } from '@/hooks/useAppState';
import { cn } from '@/lib/utils';
import type { UserProfile } from '@/types/schema';

interface PrepProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}

type TimelinePreset = '14d' | '30d' | 'custom' | 'self-paced';

function addDaysIso(days: number): string {
  return getLocalDateKey(Date.now() + days * 24 * 60 * 60 * 1000);
}

export function PrepProfileModal({
  open,
  onOpenChange,
  onSaved,
}: PrepProfileModalProps) {
  const { storageState, updateProfile } = useAppState();
  const profile = storageState.profile;

  const [name, setName] = useState(profile.name);
  const [targetLevel, setTargetLevel] = useState<UserProfile['targetLevel']>(
    profile.targetLevel
  );
  const [timelinePreset, setTimelinePreset] = useState<TimelinePreset>(
    profile.targetDate ? 'custom' : 'self-paced'
  );
  const [customDate, setCustomDate] = useState<string>(
    profile.targetDate ?? addDaysIso(14)
  );
  const [focusTrack, setFocusTrack] = useState<UserProfile['focusTrack']>(
    profile.focusTrack
  );
  const [dailyGoalQuestions, setDailyGoalQuestions] = useState<number>(
    profile.dailyGoalQuestions
  );

  useEffect(() => {
    if (!open) return;
    setName(profile.name);
    setTargetLevel(profile.targetLevel);
    setFocusTrack(profile.focusTrack);
    setDailyGoalQuestions(profile.dailyGoalQuestions);
    if (!profile.targetDate) {
      setTimelinePreset('self-paced');
      setCustomDate(addDaysIso(14));
    } else {
      setTimelinePreset('custom');
      setCustomDate(profile.targetDate);
    }
  }, [open, profile]);

  function resolveTargetDate(): string | null {
    if (timelinePreset === '14d') return addDaysIso(14);
    if (timelinePreset === '30d') return addDaysIso(30);
    if (timelinePreset === 'custom') return customDate || null;
    return null;
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    updateProfile({
      name: name.trim(),
      targetLevel,
      targetDate: resolveTargetDate(),
      focusTrack,
      dailyGoalQuestions,
      onboardingCompleted: true,
    });
    onOpenChange(false);
    onSaved?.();
  }

  function handleSkip() {
    updateProfile({
      onboardingCompleted: true,
    });
    onOpenChange(false);
  }

  const isFirstTime = !profile.onboardingCompleted;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={isFirstTime ? 'Tailor Your Prep Plan — 30 sec' : 'Prep Profile Settings'}
        description="Weights your diagnostic questions, daily plan, and difficulty mix to match your interview target."
      >
        <form onSubmit={handleSave} className="space-y-5 text-xs">
          <div className="space-y-1.5">
            <label
              htmlFor="prep-name"
              className="flex items-center gap-2 font-medium text-neutral-100"
            >
              <User className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
              Your name (optional)
            </label>
            <input
              id="prep-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Maya"
              className="h-11 sm:h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-base sm:text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-red-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 font-medium text-neutral-100">
              <Target className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
              Target level
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { id: 'mid', label: 'Mid-Level', hint: 'Core JS & React' },
                  { id: 'senior', label: 'Senior', hint: 'Medium + Hard mix' },
                  { id: 'staff', label: 'Staff / Principal', hint: 'Hard & edge cases' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTargetLevel(opt.id)}
                  className={cn(
                    'rounded-lg border p-3 text-left transition-colors duration-150 cursor-pointer',
                    targetLevel === opt.id
                      ? 'border-red-500/30 bg-red-500/10 text-red-400'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700'
                  )}
                >
                  <div className="text-xs font-medium text-neutral-100">{opt.label}</div>
                  <div className="mt-0.5 text-xs text-neutral-500">{opt.hint}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 font-medium text-neutral-100">
              <Calendar className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
              Interview timeline
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { id: '14d', label: '14 days' },
                  { id: '30d', label: '30 days' },
                  { id: 'custom', label: 'Custom date' },
                  { id: 'self-paced', label: 'Self-paced' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimelinePreset(opt.id)}
                  className={cn(
                    'h-10 sm:h-9 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 cursor-pointer',
                    timelinePreset === opt.id
                      ? 'border-red-500/30 bg-red-500/10 text-red-400'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {timelinePreset === 'custom' && (
              <input
                type="date"
                aria-label="Custom interview date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="mt-2 h-11 sm:h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 font-mono text-base sm:text-xs text-neutral-100 focus:border-red-500 focus:outline-none"
              />
            )}
          </div>

          <div className="space-y-2">
            <div className="font-medium text-neutral-100">Primary focus track</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { id: 'balanced', label: 'Balanced', hint: 'All 9 pillars' },
                  { id: 'react-ui', label: 'React & UI', hint: 'Hooks, DOM, CSS, A11y' },
                  { id: 'js-internals', label: 'JS Internals', hint: 'Closures, Async, Polyfills' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFocusTrack(opt.id)}
                  className={cn(
                    'rounded-lg border p-3 text-left transition-colors duration-150 cursor-pointer',
                    focusTrack === opt.id
                      ? 'border-red-500/30 bg-red-500/10 text-red-400'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700'
                  )}
                >
                  <div className="text-xs font-medium text-neutral-100">{opt.label}</div>
                  <div className="mt-0.5 text-xs text-neutral-500">{opt.hint}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-neutral-100">Daily goal</div>
              <div className="text-xs text-neutral-500">Questions completed per day</div>
            </div>
            <div className="inline-flex w-full sm:w-auto rounded-lg border border-neutral-800 bg-neutral-900 p-1">
              {[5, 10, 15].map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => setDailyGoalQuestions(goal)}
                  className={cn(
                    'h-10 sm:h-7 flex-1 sm:flex-none rounded-md px-3 font-mono text-xs font-medium tabular-nums transition-colors duration-150 cursor-pointer',
                    dailyGoalQuestions === goal
                      ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                      : 'text-neutral-400 hover:text-neutral-100 border border-transparent'
                  )}
                >
                  {goal}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-neutral-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
            {isFirstTime ? (
              <Button variant="ghost" size="md" onClick={handleSkip} className="w-full sm:w-auto">
                Skip for now
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="md"
                onClick={() => onOpenChange(false)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
            )}
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
              Save Prep Profile
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
