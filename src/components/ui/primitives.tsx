import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'secondary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-red-600 text-white hover:bg-red-500 border border-red-500/30',
      secondary:
        'bg-neutral-800 text-neutral-100 hover:bg-neutral-700 border border-neutral-700/80',
      outline:
        'bg-transparent text-neutral-300 hover:bg-neutral-800 hover:text-neutral-50 border border-neutral-800',
      ghost:
        'bg-transparent text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 border border-transparent',
      danger:
        'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-9 sm:h-8 px-3 text-xs gap-2 rounded-md',
      md: 'h-11 sm:h-9 px-4 text-sm gap-2 rounded-lg',
      icon: 'h-10 w-10 sm:h-8 sm:w-8 p-0 justify-center rounded-md',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center whitespace-nowrap shrink-0 font-medium transition-[color,background-color,border-color,transform] duration-150 ease-bench active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500 disabled:pointer-events-none disabled:opacity-45 cursor-pointer',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'crimson' | 'signal' | 'pass' | 'fail';
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  const tones: Record<NonNullable<BadgeProps['tone']>, string> = {
    neutral:
      'bg-neutral-800/80 text-neutral-400 border-neutral-700/80',
    crimson:
      'bg-red-500/10 text-red-400 border-red-500/30',
    signal:
      'bg-amber-500/10 text-amber-400 border-amber-500/30',
    pass:
      'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    fail:
      'bg-rose-500/10 text-rose-400 border-rose-500/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-normal leading-4 border',
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-xl border border-neutral-800 bg-neutral-900',
        className
      )}
      {...props}
    />
  );
}

export const Tabs = TabsPrimitive.Root;

export const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'flex w-full items-center gap-2 overflow-x-auto no-scrollbar border-b border-neutral-800 px-3 sm:px-4',
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

export const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex min-h-[44px] sm:min-h-0 shrink-0 whitespace-nowrap items-center gap-2 border-b-2 border-transparent px-2 py-3 text-xs font-medium text-neutral-400 transition-colors duration-150 hover:text-neutral-100 data-[state=active]:border-red-500 data-[state=active]:text-neutral-50 cursor-pointer',
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

export const TabsContent = TabsPrimitive.Content;

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;

export function DialogContent({
  className,
  children,
  title,
  description,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
  title: string;
  description?: string;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/75" />
      <DialogPrimitive.Content
        className={cn(
          'fixed inset-x-0 bottom-0 top-auto z-50 w-full max-h-[90dvh] overflow-y-auto rounded-t-2xl rounded-b-none border-t sm:border border-neutral-800 bg-neutral-900 p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] text-neutral-50 focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[94vw] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:max-h-[85vh] sm:p-6',
          className
        )}
        {...props}
      >
        <div className="mb-4 sm:mb-5 flex items-start justify-between gap-4 border-b border-neutral-800 pb-4">
          <div>
            <DialogPrimitive.Title className="text-base font-medium text-neutral-50">
              {title}
            </DialogPrimitive.Title>
            {description && (
              <DialogPrimitive.Description className="mt-1 text-xs leading-5 text-neutral-400">
                {description}
              </DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close
            aria-label="Close dialog"
            className="flex h-10 w-10 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md text-neutral-500 transition-colors duration-150 hover:bg-neutral-800 hover:text-neutral-100 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
