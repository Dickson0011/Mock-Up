import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Code2,
  Flame,
  ListChecks,
  Play,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { ALL_CONCEPT_TAGS } from '@/data/taxonomy';
import {
  calculateStreakDays,
  getDaysUntilDate,
  getLocalDateKey,
} from '@/engine/storage';
import { buildDailyPlan, type DailyPlanStep } from '@/engine/telemetry';
import { useAppState } from '@/hooks/useAppState';
import { formatRelativeTime } from '@/lib/format';
import type { ConceptTag, QuestionItem } from '@/types/schema';

interface ProgressiveHeroProps {
  onLaunchBaseline: () => void;
  onLaunchMockInterview: () => void;
  onStartDailyStep: (step: DailyPlanStep) => void;
  onNavigateMCQs: (tag?: ConceptTag) => void;
  onNavigateCodingLab: (tag?: ConceptTag) => void;
  onOpenQuestion: (q: QuestionItem) => void;
  onOpenProfile: () => void;
}

export function ProgressiveHero({
  onLaunchBaseline,
  onLaunchMockInterview,
  onStartDailyStep,
  onNavigateMCQs,
  onNavigateCodingLab,
  onOpenProfile,
}: ProgressiveHeroProps) {
  const {
    mcqs,
    challenges,
    storageState,
    effectiveTagStats,
    assessedConceptsCount,
  } = useAppState();

  const profile = storageState.profile;
  const daysLeft = getDaysUntilDate(profile.targetDate);
  const streak = calculateStreakDays(storageState.dailyActivity);
  const todayKey = getLocalDateKey();
  const doneToday = storageState.dailyActivity?.[todayKey]?.completedIds.length ?? 0;
  const goalPct = Math.min(
    100,
    Math.round((doneToday / Math.max(1, profile.dailyGoalQuestions)) * 100)
  );

  const solidOrReadyCount = ALL_CONCEPT_TAGS.filter(
    (tag) =>
      effectiveTagStats[tag].attemptsCount > 0 &&
      effectiveTagStats[tag].masteryScore >= 75
  ).length;

  // Phase 1: Baseline Calibration (< 4 of 9 concepts attempted)
  if (assessedConceptsCount < 4) {
    const greetingName = profile.name ? `, ${profile.name}` : '';
    const levelText =
      profile.targetLevel === 'staff'
        ? 'Staff'
        : profile.targetLevel === 'senior'
          ? 'Senior'
          : 'Mid-level';

    return (
      <Card className="border-neutral-800 bg-neutral-900 p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="crimson">Phase 1 · Baseline calibration</Badge>
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 text-xs text-neutral-400 hover:text-neutral-100 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>
                  {levelText} track · {profile.focusTrack.replace('-', ' ')}
                </span>
              </button>
            </div>

            <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-neutral-50">
              Welcome{greetingName} — Let&apos;s map your real skill gaps
            </h1>
            <p className="text-sm leading-relaxed text-neutral-400">
              Step 1: Run Your 9-Question Baseline Diagnostic (~8 min). One targeted output-prediction MCQ per pillar calibrates your skill radar and unlocks your daily prep plan.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5 shrink-0">
            <Button
              variant="primary"
              size="md"
              onClick={onLaunchBaseline}
              className="w-full sm:w-auto"
            >
              <Play className="h-4 w-4" strokeWidth={1.5} />
              Start 9-Question Diagnostic
            </Button>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2.5">
              <Button
                variant="secondary"
                size="md"
                onClick={() => onNavigateMCQs()}
                className="w-full sm:w-auto px-3 sm:px-4"
              >
                <ListChecks className="h-4 w-4 shrink-0 text-neutral-400" strokeWidth={1.5} />
                <span className="truncate">Browse {mcqs.length} MCQs</span>
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => onNavigateCodingLab()}
                className="w-full sm:w-auto px-3 sm:px-4"
              >
                <Code2 className="h-4 w-4 shrink-0 text-neutral-400" strokeWidth={1.5} />
                <span className="truncate">Jump to Coding Lab</span>
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // Phase 3: Interview-Ready & Maintenance (>= 7 of 9 concepts >= 75%)
  if (solidOrReadyCount >= 7) {
    const stalePillars = ALL_CONCEPT_TAGS.map((tag) => effectiveTagStats[tag])
      .sort((a, b) => (a.lastPracticedAt ?? 0) - (b.lastPracticedAt ?? 0))
      .slice(0, 3);

    return (
      <Card className="border-emerald-500/30 bg-neutral-900 p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="pass">Phase 3 · Interview-ready maintenance</Badge>
              <span className="font-mono text-xs text-neutral-400 tabular-nums">
                {solidOrReadyCount}/9 pillars solid · {streak}-day streak
                {daysLeft !== null ? ` · ${daysLeft}d to interview` : ''}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-neutral-50">
              {profile.name ? `${profile.name}'s` : 'Your'} Readiness Bench
            </h1>
            <p className="text-sm text-neutral-400">
              Keep your edge sharp with full timed mixed mocks and targeted refreshers on your least-recently-practiced concepts.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-neutral-500">Needs refresh:</span>
              {stalePillars.map((p) => (
                <button
                  key={p.tag}
                  type="button"
                  onClick={() => onNavigateCodingLab(p.tag)}
                  className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-xs text-neutral-100 hover:border-red-500/40 cursor-pointer"
                >
                  <span>{p.label}</span>
                  <span className="font-mono text-neutral-500">
                    {formatRelativeTime(p.lastPracticedAt)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="primary"
              size="md"
              onClick={onLaunchMockInterview}
              className="w-full sm:w-auto whitespace-normal sm:whitespace-nowrap text-center"
            >
              <Timer className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              Run Timed Mixed Mock Interview (30 min)
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  // Phase 2: Guided Daily Plan
  const dailySteps = buildDailyPlan(mcqs, challenges, storageState);
  const planTitle = profile.name ? `${profile.name}'s Prep Plan` : 'Your Prep Plan';

  return (
    <Card className="border-neutral-800 bg-neutral-900 p-4 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-neutral-800 pb-4 sm:pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="crimson">Phase 2 · Guided daily plan</Badge>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-neutral-400 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-neutral-500" strokeWidth={1.5} />
              {daysLeft !== null ? `${daysLeft} days to interview` : 'Self-paced'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-neutral-400 tabular-nums">
              <Flame className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.5} />
              {streak}-day streak
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-neutral-50">
            {planTitle}
          </h1>
        </div>

        <div className="w-full sm:w-auto sm:min-w-[220px] rounded-lg border border-neutral-800 bg-neutral-950 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-400">Daily goal</span>
            <span className="font-mono font-medium text-neutral-100 tabular-nums">
              {doneToday} / {profile.dailyGoalQuestions} done today
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded bg-neutral-800">
            <div
              className="h-full bg-red-600 transition-[width] duration-300 ease-bench"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 sm:mt-5 space-y-3">
        <div className="text-xs font-medium text-neutral-400">
          Today&apos;s recommended session
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {dailySteps.map((step, idx) => (
            <div
              key={step.id}
              className="flex flex-col justify-between rounded-lg border border-neutral-800 bg-neutral-950 p-3.5 sm:p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-neutral-100">
                    {step.completed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" strokeWidth={1.5} />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-neutral-500" strokeWidth={1.5} />
                    )}
                    <span>
                      {idx + 1}. {step.title}
                    </span>
                  </span>
                  {step.completed && <Badge tone="pass">Done</Badge>}
                </div>

                <p className="mt-2 text-xs leading-5 text-neutral-400">
                  {step.description}
                </p>
              </div>

              <div className="mt-4 flex justify-end">
                <Button
                  variant={step.completed ? 'outline' : 'secondary'}
                  size="sm"
                  disabled={step.questions.length === 0}
                  onClick={() => onStartDailyStep(step)}
                  className="w-full sm:w-auto"
                >
                  {step.id === 'hands-on-build'
                    ? 'Launch IDE'
                    : step.id === 'redemption-review'
                      ? 'Review'
                      : 'Start'}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
