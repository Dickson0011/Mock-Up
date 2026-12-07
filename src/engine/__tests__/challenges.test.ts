import { afterEach, describe, expect, it } from 'vitest';
import ts from 'typescript';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import challengesJson from '@/data/challenges.json';
import mcqsJson from '@/data/mcqs.json';
import { ALL_CONCEPT_TAGS } from '@/data/taxonomy';
import { validateCodingChallenge, validateMCQItem } from '@/engine/parser';
import type { CodingChallenge, MCQItem } from '@/types/schema';

const mcqs = mcqsJson as unknown as MCQItem[];
const challenges = challengesJson as unknown as CodingChallenge[];

afterEach(() => {
  cleanup();
});

function compileCjs(code: string, loader: 'js' | 'jsx'): string {
  return ts.transpileModule(code, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: loader === 'jsx' ? ts.JsxEmit.React : ts.JsxEmit.None,
      esModuleInterop: true,
      allowJs: true,
    },
  }).outputText;
}

function runChallengeTestSuite(challenge: CodingChallenge) {
  const isReact = challenge.template === 'react';
  const entryPath = isReact ? '/App.js' : '/index.js';
  const loader = isReact ? 'jsx' : 'js';

  const solutionCjs = compileCjs(challenge.solutionFiles[entryPath], loader);
  const solutionMod = { exports: {} as Record<string, unknown> };
  const solutionRequire = (id: string) => {
    if (id === 'react') return React;
    if (id === './styles.css') return {};
    throw new Error(`Unexpected import in solution: ${id}`);
  };
  new Function('module', 'exports', 'require', solutionCjs)(
    solutionMod,
    solutionMod.exports,
    solutionRequire
  );

  const testCjs = compileCjs(challenge.testFile.code, loader);
  const recordedTests: Array<{ name: string; fn: () => unknown }> = [];
  const fakeDescribe = (_name: string, suiteFn: () => void) => suiteFn();
  const fakeTest = (name: string, fn: () => unknown) => {
    recordedTests.push({ name, fn });
  };

  const testRequire = (id: string) => {
    if (id === './index' || id === './App') return solutionMod.exports;
    if (id === 'react') return React;
    if (id === '@testing-library/react') {
      return { render, screen, fireEvent, cleanup };
    }
    throw new Error(`Unexpected import in test: ${id}`);
  };

  new Function(
    'exports',
    'require',
    'describe',
    'test',
    'it',
    'expect',
    testCjs
  )({}, testRequire, fakeDescribe, fakeTest, fakeTest, expect);

  return recordedTests;
}

describe('seeded corpus validation & reference solution suites', () => {
  it('validates all seeded MCQs and covers all 9 concept tags', () => {
    expect(mcqs.length).toBeGreaterThanOrEqual(50);
    const coveredTags = new Set<string>();
    for (const q of mcqs) {
      expect(validateMCQItem(q)).toBe(true);
      for (const tag of q.tags) coveredTags.add(tag);
    }
    for (const tag of ALL_CONCEPT_TAGS) {
      expect(coveredTags.has(tag)).toBe(true);
    }
  });

  it('validates all 15 coding challenges (10 JS + 5 UI)', () => {
    expect(challenges).toHaveLength(15);
    expect(challenges.filter((c) => c.subtype === 'js-utility')).toHaveLength(10);
    expect(challenges.filter((c) => c.subtype === 'ui-component')).toHaveLength(5);
    for (const c of challenges) {
      expect(validateCodingChallenge(c)).toBe(true);
    }
  });

  for (const challenge of challenges) {
    it(`passes reference solution tests for ${challenge.id}`, async () => {
      const suiteTests = runChallengeTestSuite(challenge);
      expect(suiteTests.length).toBeGreaterThan(0);
      for (const t of suiteTests) {
        try {
          await t.fn();
        } finally {
          cleanup();
        }
      }
    });
  }
});
