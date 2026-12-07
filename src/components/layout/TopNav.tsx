import React, { useEffect, useRef, useState } from 'react';
import {
  Code2,
  Download,
  Flame,
  LayoutDashboard,
  ListChecks,
  MoreVertical,
  RefreshCw,
  Terminal,
  Upload,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { getDaysUntilDate } from '@/engine/storage';
import { useAppState } from '@/hooks/useAppState';
import { getMasteryTextClass } from '@/lib/format';
import { cn } from '@/lib/utils';

export type AppView = 'dashboard' | 'mcqs' | 'coding-lab' | 'drill' | 'mcq' | 'coding';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: 'dashboard' | 'mcqs' | 'coding-lab' | 'drill') => void;
  onOpenSync: () => void;
  onOpenProfile: () => void;
  onNotify: (msg: string, tone?: 'neutral' | 'pass' | 'fail') => void;
}

export function TopNav({
  activeView,
  onNavigate,
  onOpenSync,
  onOpenProfile,
  onNotify,
}: TopNavProps) {
  const {
    storageState,
    calibratedReadiness,
    syncedCache,
    exportProgress,
    importProgress,
  } = useAppState();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    function handlePointerDown(e: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const syncedCount = syncedCache.mcqs.length + syncedCache.challenges.length;
  const profile = storageState.profile;
  const daysLeft = getDaysUntilDate(profile.targetDate);
  const levelLabel =
    profile.targetLevel === 'staff'
      ? 'Staff'
      : profile.targetLevel === 'senior'
        ? 'Senior'
        : 'Mid';
  const profileLabel = profile.name
    ? daysLeft !== null
      ? `${profile.name} · ${daysLeft}d`
      : `${profile.name} · ${levelLabel}`
    : daysLeft !== null
      ? `${levelLabel} · ${daysLeft}d left`
      : `${levelLabel} · Self-paced`;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importProgress(String(reader.result ?? ''));
        onNotify('Progress backup imported.', 'pass');
      } catch (err) {
        onNotify(
          err instanceof Error ? err.message : 'Failed to import JSON backup.',
          'fail'
        );
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  }

  const navItems: Array<{
    id: 'dashboard' | 'mcqs' | 'coding-lab' | 'drill';
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="h-4 w-4" strokeWidth={1.5} />,
    },
    {
      id: 'mcqs',
      label: 'MCQs',
      icon: <ListChecks className="h-4 w-4" strokeWidth={1.5} />,
    },
    {
      id: 'coding-lab',
      label: 'Coding Lab',
      icon: <Code2 className="h-4 w-4" strokeWidth={1.5} />,
    },
    {
      id: 'drill',
      label: 'Weakness Drill',
      icon: <Flame className="h-4 w-4" strokeWidth={1.5} />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between gap-2 sm:gap-4 border-b border-neutral-800 bg-neutral-900 px-3 sm:px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-4 lg:gap-6">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex min-h-[44px] md:min-h-0 shrink-0 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500 rounded-md cursor-pointer whitespace-nowrap"
        >
          <Terminal className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
          <span className="font-mono text-base font-medium text-neutral-50">
            FE<span className="text-red-500">//</span>FORGE
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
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
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs lg:text-sm font-normal transition-colors duration-150 ease-bench cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500',
                  isActive
                    ? 'bg-red-500/10 text-red-400 border border-red-500/30 font-medium'
                    : 'text-neutral-400 hover:bg-neutral-800/70 hover:text-neutral-100 border border-transparent'
                )}
              >
                <span className={isActive ? 'text-red-400' : 'text-neutral-500'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div ref={menuContainerRef} className="relative flex shrink-0 items-center gap-1.5 lg:gap-2">
        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 lg:px-2.5">
          <span className="hidden lg:inline text-xs text-neutral-500">Readiness:</span>
          {calibratedReadiness === null ? (
            <span className="font-mono text-xs text-neutral-400">Uncalibrated</span>
          ) : (
            <span
              className={cn(
                'font-mono text-xs font-medium tabular-nums',
                getMasteryTextClass(calibratedReadiness)
              )}
            >
              {calibratedReadiness}%
            </span>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenProfile}
          aria-label="Edit Prep Profile"
          title="Edit Prep Profile"
          className="inline-flex px-2.5 sm:px-3"
        >
          <User className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
          <span className="hidden sm:inline font-mono text-xs tabular-nums">{profileLabel}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenSync}
          title="Sync external GitHub question banks"
          className="hidden md:inline-flex"
        >
          <RefreshCw className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
          <span className="hidden lg:inline">Sync Bank</span>
          {syncedCount > 0 && (
            <span className="font-mono text-xs text-red-400 tabular-nums">
              +{syncedCount}
            </span>
          )}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            exportProgress();
            onNotify('Exported progress backup.', 'pass');
          }}
          title="Export progress JSON"
          className="hidden md:inline-flex"
        >
          <Download className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
          <span className="hidden xl:inline">Export</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          title="Import progress JSON"
          className="hidden md:inline-flex"
        >
          <Upload className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
          <span className="hidden xl:inline">Import</span>
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="More actions"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="md:hidden"
        >
          <MoreVertical className="h-4 w-4 text-neutral-300" strokeWidth={1.5} />
        </Button>

        {menuOpen && (
          <div
            role="menu"
            aria-label="Workspace actions"
            className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-neutral-800 bg-neutral-900 p-1.5 shadow-xl md:hidden"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onOpenSync();
              }}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-xs font-medium text-neutral-100 transition-colors hover:bg-neutral-800 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <RefreshCw className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
                Sync Bank
              </span>
              {syncedCount > 0 && (
                <span className="font-mono text-xs text-red-400 tabular-nums">
                  +{syncedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                exportProgress();
                onNotify('Exported progress backup.', 'pass');
              }}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-neutral-100 transition-colors hover:bg-neutral-800 cursor-pointer"
            >
              <Download className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
              Export Progress JSON
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                fileInputRef.current?.click();
              }}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-neutral-100 transition-colors hover:bg-neutral-800 cursor-pointer"
            >
              <Upload className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />
              Import Progress JSON
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>
    </header>
  );
}
