import React from 'react';
import { Code2, Flame, LayoutDashboard, ListChecks } from 'lucide-react';
import type { AppView } from '@/components/layout/TopNav';
import { cn } from '@/lib/utils';

interface MobileBottomNavProps {
  activeView: AppView;
  onNavigate: (view: 'dashboard' | 'mcqs' | 'coding-lab' | 'drill') => void;
}

export function MobileBottomNav({ activeView, onNavigate }: MobileBottomNavProps) {
  const navItems: Array<{
    id: 'dashboard' | 'mcqs' | 'coding-lab' | 'drill';
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'dashboard',
      label: 'Home',
      icon: <LayoutDashboard className="h-5 w-5" strokeWidth={1.5} />,
    },
    {
      id: 'mcqs',
      label: 'MCQs',
      icon: <ListChecks className="h-5 w-5" strokeWidth={1.5} />,
    },
    {
      id: 'coding-lab',
      label: 'Code Lab',
      icon: <Code2 className="h-5 w-5" strokeWidth={1.5} />,
    },
    {
      id: 'drill',
      label: 'Drill',
      icon: <Flame className="h-5 w-5" strokeWidth={1.5} />,
    },
  ];

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-800 bg-neutral-900/95 backdrop-blur-md pb-safe md:hidden">
      <nav aria-label="Mobile navigation" className="grid grid-cols-4">
        {navItems.map((item) => {
          const isActive =
            activeView === item.id ||
            (activeView === 'mcq' && item.id === 'mcqs') ||
            (activeView === 'coding' && item.id === 'coding-lab');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors duration-150 ease-bench cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500',
                isActive ? 'text-red-400' : 'text-neutral-400 hover:text-neutral-100'
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-4 right-4 h-0.5 rounded-full bg-red-500"
                />
              )}
              <span className={isActive ? 'text-red-400' : 'text-neutral-500'}>
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
