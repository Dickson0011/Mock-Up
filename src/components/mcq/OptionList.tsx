import { CheckCircle2, XCircle } from 'lucide-react';
import { FormattedInlineText } from '@/components/ui/FormattedInlineText';
import { cn } from '@/lib/utils';

interface OptionListProps {
  options: [string, string, string, string];
  selectedIndex: number | null;
  correctIndex: 0 | 1 | 2 | 3;
  isSubmitted: boolean;
  onSelect: (index: 0 | 1 | 2 | 3) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function OptionList({
  options,
  selectedIndex,
  correctIndex,
  isSubmitted,
  onSelect,
}: OptionListProps) {
  return (
    <div className="space-y-2" role="radiogroup" aria-label="Answer options">
      {options.map((text, idx) => {
        const optionIndex = idx as 0 | 1 | 2 | 3;
        const isSelected = selectedIndex === optionIndex;
        const isCorrect = optionIndex === correctIndex;

        let containerClass =
          'border-neutral-800 bg-neutral-950 hover:border-neutral-700 hover:bg-neutral-800/40';
        let badgeClass =
          'border-neutral-700 bg-neutral-900 text-neutral-400';

        if (!isSubmitted && isSelected) {
          containerClass = 'border-red-500/40 bg-red-500/10';
          badgeClass = 'border-red-500/40 bg-red-600 text-white';
        } else if (isSubmitted) {
          if (isCorrect) {
            containerClass = 'border-emerald-500/40 bg-emerald-500/10';
            badgeClass = 'border-emerald-500/40 bg-emerald-500 text-neutral-950';
          } else if (isSelected && !isCorrect) {
            containerClass = 'border-rose-500/30 bg-rose-500/10';
            badgeClass = 'border-rose-500/30 bg-rose-500/15 text-rose-400';
          } else {
            containerClass =
              'border-neutral-800/60 bg-neutral-950/60 opacity-60';
          }
        }

        return (
          <button
            key={optionIndex}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={isSubmitted}
            onClick={() => onSelect(optionIndex)}
            className={cn(
              'flex min-h-[52px] w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-3 sm:px-4 sm:py-2.5 text-left transition-colors duration-150 ease-bench active:scale-[0.99] cursor-pointer disabled:cursor-default disabled:active:scale-100',
              containerClass
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-medium',
                  badgeClass
                )}
              >
                {LETTERS[optionIndex]}
              </span>
              <span className="text-sm text-neutral-100 break-words">
                <FormattedInlineText text={text} />
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isSubmitted && isCorrect && (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.5} />
              )}
              {isSubmitted && isSelected && !isCorrect && (
                <XCircle className="h-4 w-4 text-rose-400" strokeWidth={1.5} />
              )}
              {!isSubmitted && (
                <kbd className="hidden rounded border border-neutral-800 bg-neutral-900 px-1.5 py-0.5 font-mono text-xs text-neutral-500 sm:inline-block">
                  {optionIndex + 1}
                </kbd>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
