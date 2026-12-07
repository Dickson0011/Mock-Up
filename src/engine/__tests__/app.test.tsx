import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from '@/App';

vi.mock('@/engine/sync', async () => {
  const actual = await vi.importActual<typeof import('@/engine/sync')>('@/engine/sync');
  return {
    ...actual,
    loadSyncedBankCache: vi.fn().mockResolvedValue({
      version: 1,
      lastSyncedAt: null,
      mcqs: [],
      challenges: [],
      sourceResults: {},
    }),
  };
});

describe('FE//Forge App UI integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it(
    'completes 30s Prep Profile setup, verifies uncalibrated cold-start, solves an MCQ, and navigates Coding Lab',
    async () => {
      render(<App />);

      // First-load Prep Profile modal opens
      expect(
        await screen.findByText(/Tailor Your Prep Plan — 30 sec/i)
      ).toBeTruthy();

      fireEvent.change(screen.getByLabelText(/Your name/i), {
        target: { value: 'Maya' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Save Prep Profile/i }));

      // Cold-start checks: zero fake 50% anywhere
      expect(await screen.findByText(/Welcome, Maya/i)).toBeTruthy();
      expect(screen.getByText('Uncalibrated')).toBeTruthy();
      expect(screen.getByText('Complete baseline to unlock')).toBeTruthy();
      expect(screen.getByText('Pending')).toBeTruthy();
      expect(screen.queryByText('50%')).toBeNull();
      expect(screen.getByText(/Run diagnostic to plot your skill map/i)).toBeTruthy();

      // Navigate to MCQs tab
      const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
      fireEvent.click(within(nav).getByRole('button', { name: /^MCQs$/i }));
      expect(screen.getByPlaceholderText('Search')).toBeTruthy();
      expect(screen.getByRole('button', { name: /5-Question Sprint/i })).toBeTruthy();

      const solveButtons = screen.getAllByRole('button', { name: /Solve/i });
      fireEvent.click(solveButtons[0]);

      // Locked drawer before submit
      expect(screen.getByText(/Editorial & Study Materials Locked/i)).toBeTruthy();

      const radios = screen.getAllByRole('radio');
      expect(radios).toHaveLength(4);
      fireEvent.click(radios[1]);
      fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));

      // Editorial drawer unlocks and readiness calibrates
      expect(screen.getByText(/Editorial & Study Drawer/i)).toBeTruthy();
      expect(screen.queryByText('Uncalibrated')).toBeNull();

      // Navigate to Coding Lab tab
      fireEvent.click(within(nav).getByRole('button', { name: /^Coding Lab$/i }));
      expect(screen.getByText(/JS Utilities & Polyfills/i)).toBeTruthy();
      expect(screen.getByText(/React UI Component Builds/i)).toBeTruthy();
      expect(screen.getAllByRole('button', { name: /Open Workspace/i }).length).toBe(15);
    },
    15000
  );
});
