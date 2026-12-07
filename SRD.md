# System Requirements Document (SRD)

## 1. System Overview & Architecture

### 1.1 Purpose
Build a zero-backend, client-side frontend interview preparation and diagnostic platform modeled after **GreatFrontEnd** and **BigFrontEnd.dev**. The system evaluates candidates across **Multiple-Choice / Output Prediction** and **Live Coding / UI Component Builds**, automatically grades code in the browser via unit tests, tracks concept-level proficiency, and generates targeted remediation queues for weak spots.

### 1.2 Technical Stack
* **Framework:** React 18+ with TypeScript and Vite
* **Styling & UI Primitives:** Tailwind CSS, `shadcn/ui` (Radix primitives), `lucide-react`
* **Split-Pane Layout:** `react-resizable-panels`
* **In-Browser Code Execution & Test Runner:** `@codesandbox/sandpack-react` (`SandpackProvider`, `SandpackCodeEditor`, `SandpackPreview`, `SandpackTests`, `SandpackConsole`)
* **Syntax Highlighting (MCQs & Editorials):** `shiki` or `prism-react-renderer`
* **State & Telemetry Persistence:** Browser `localStorage` with JSON state export/import backup

### 1.3 Project Directory Structure
```text
├── scripts/
│   └── seed-questions.ts          # Build-time Markdown parser -> JSON data files
├── src/
│   ├── data/
│   │   ├── taxonomy.ts            # Master list of concept tags & study doc mappings
│   │   ├── mcqs.json              # Normalized MCQ & output-prediction bank
│   │   └── challenges.json        # Normalized coding challenges + Jest test suites
│   ├── engine/
│   │   ├── telemetry.ts           # Proficiency scoring, decay, and weakness ranking
│   │   └── storage.ts             # localStorage read/write, schema versioning, export/import
│   ├── components/
│   │   ├── layout/                # TopNav, Shell
│   │   ├── dashboard/             # ReadinessKPIs, ConceptMasteryMatrix, DrillLauncher
│   │   ├── bank/                  # QuestionTable, FilterBar
│   │   ├── mcq/                   # MCQArena, CodeSnippetCard, OptionList
│   │   ├── workspace/             # CodingWorkspace, SandpackRunner, TestResultsPane
│   │   └── study/                 # SolutionDrawer, StudyResourceCard
│   └── App.tsx
```

---

## 2. Functional Requirements

### FR-1: Dual-Mode Assessment Engine
1. **Mode A — MCQ & Output Prediction:**
   * Displays a prompt, optional syntax-highlighted JavaScript/React/CSS code block, 4 mutually exclusive options, and an optional countdown timer (default: `90s`).
   * Supports keyboard shortcuts (`1`–`4` to select option, `Enter` to submit, `N` for next question).
   * Immediately evaluates correctness upon submission and records time elapsed.
2. **Mode B — Live Coding & UI Component Builds:**
   * Uses `@codesandbox/sandpack-react` to run a client-side bundler and Jest-compatible test runner (`SandpackTests`) with zero server execution.
   * Supports two sub-types:
     * **JS Utility / Polyfill Challenges:** Starter file (`index.js`) + hidden/read-only test file (`index.test.js`) testing functions like `debounce`, `Promise.all`, `deepEqual`, and `EventEmitter`.
     * **UI Component Builds:** Starter files (`App.js`, `styles.css`) + live preview iframe (`SandpackPreview`) + automated DOM/accessibility tests (`App.test.js` using `@testing-library/dom` assertions) for components like Tabs, Accordion, Modal, and Autocomplete.
   * Captures structured test results (`passedCount`, `totalCount`, `failedTestNames`) upon test suite completion.

### FR-2: Below-the-Fold Solution & Study Drawer
1. **Gated Access:**
   * The editorial and study drawer remains locked while a question is in progress.
   * Unlocks automatically when an MCQ is submitted, when 100% of coding unit tests pass, or when the user clicks **"Reveal Solution (Counts as Assisted)"**.
2. **Drawer Tabs:**
   * **Reference Solution:** Clean, annotated canonical code with a **"Copy"** button and (for coding mode) a **"Load Reference into Editor"** button.
   * **Pitfalls & Complexity:** Key edge cases, time/space complexity (for JS utilities), or render/accessibility considerations (for UI builds).
   * **Targeted Study Materials:** Concept-specific documentation links (MDN, `react.dev`, `web.dev`) and a curated list of 2–3 related follow-up questions sharing the same weak concept tags.

### FR-3: Automated Weak-Spot Telemetry & Mastery Engine
1. **Concept Taxonomy:** Every item in `mcqs.json` and `challenges.json` is tagged with 1–3 granular tags from a fixed taxonomy:
   * `closures-scope`, `event-loop-async`, `prototypes-this`, `js-builtins-polyfills`, `react-hooks-state`, `react-rendering-perf`, `dom-events`, `css-layout-cascade`, `web-accessibility`.
2. **Proficiency Scoring Algorithm:**
   * Each `ConceptTag` maintains a dynamic `masteryScore` (`0` to `100`, initialized at `50` with `confidence: 'untested'`).
   * On every attempt, calculate `attemptScore` (`0.0` to `1.0`):
     * **MCQ:** `1.0` if correct (`0.85` if solved after target timer), `0.0` if incorrect.
     * **Coding:** `(passedTests / totalTests)` multiplied by `0.5` if solution was revealed prior to passing all tests.
   * Update tag mastery using an exponential moving average (EMA) weighted by recency (`alpha = 0.35`):
     `NewScore = clamp(round(OldScore * (1 - 0.35) + (attemptScore * 100) * 0.35), 0, 100)`
   * Apply a mild time-decay penalty (`-2` points per 7 days unpracticed, floored at `40`) so stale concepts resurface.
3. **Weakness Drill Queue Generator:**
   * Clicking **"Drill Weak Spots"** builds a 5- or 10-question mixed session (70% coding challenges, 30% MCQs) sorted by:
     1. Questions tagged with concepts where `masteryScore < 65`.
     2. Previously failed or assisted questions not yet re-solved cleanly.
     3. Unseen questions in `untested` concept tags.

### FR-4: Build-Time Data Seeding Pipeline
* A Node/TypeScript CLI script (`npm run seed`) fetches raw Markdown files from permissive open-source repositories (e.g., `lydiahallie/javascript-questions`, `sudheerj/reactjs-interview-questions`, `sadanandpai/frontend-mini-challenges`) or local Markdown seeds, parses question prompts, code blocks, options, and explanations via regex/AST, validates against the TypeScript schema, and writes `src/data/mcqs.json` and `src/data/challenges.json`.

---

## 3. Data Schemas (`src/types/schema.ts`)

```typescript
export type ConceptTag =
  | 'closures-scope'
  | 'event-loop-async'
  | 'prototypes-this'
  | 'js-builtins-polyfills'
  | 'react-hooks-state'
  | 'react-rendering-perf'
  | 'dom-events'
  | 'css-layout-cascade'
  | 'web-accessibility';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface StudyResource {
  title: string;
  url: string;
  source: 'MDN' | 'React Docs' | 'Web.dev' | 'Patterns.dev';
}

export interface MCQItem {
  id: string;
  type: 'mcq';
  title: string;
  difficulty: Difficulty;
  tags: ConceptTag[];
  targetSeconds: number;
  promptMarkdown: string;
  codeSnippet?: {
    language: 'javascript' | 'typescript' | 'jsx' | 'css';
    code: string;
  };
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationMarkdown: string;
  studyResources: StudyResource[];
}

export interface CodingChallenge {
  id: string;
  type: 'coding';
  subtype: 'js-utility' | 'ui-component';
  title: string;
  difficulty: Difficulty;
  tags: ConceptTag[];
  targetMinutes: number;
  promptMarkdown: string;
  requirements: string[];
  template: 'vanilla' | 'react';
  starterFiles: Record<string, string>;   // e.g. { '/index.js': '...' }
  testFile: {
    path: string;                         // e.g. '/index.test.js'
    code: string;
    hidden?: boolean;
  };
  solutionFiles: Record<string, string>;
  explanationMarkdown: string;
  complexityNotes: string;
  studyResources: StudyResource[];
}

export interface AttemptRecord {
  questionId: string;
  questionType: 'mcq' | 'coding';
  tags: ConceptTag[];
  timestamp: number;
  durationSeconds: number;
  passed: boolean;
  scoreRatio: number;                     // 0.0 to 1.0
  usedSolutionReveal: boolean;
  lastSavedCode?: Record<string, string>; // Persists user's last code attempt
}

export interface TagTelemetry {
  tag: ConceptTag;
  label: string;
  masteryScore: number;                   // 0 - 100
  attemptsCount: number;
  passedCount: number;
  lastPracticedAt: number | null;
}

export interface AppStorageState {
  version: 1;
  attempts: AttemptRecord[];
  tagStats: Record<ConceptTag, TagTelemetry>;
  bookmarkedIds: string[];
}
```

---

## 4. Non-Functional Requirements & 48-Hour Execution Plan

### 4.1 Non-Functional Requirements
* **Performance:** Lazy-load `@codesandbox/sandpack-react` via `React.lazy()` so the Dashboard and MCQ Arena load in `< 300ms` without bundling the Sandpack worker upfront.
* **Resilience:** Include an **"Export Progress (.json)"** and **"Import Progress"** utility in the navbar so browser storage clears never wipe historical telemetry.
* **Isolation:** All user-written JS/DOM code executes exclusively inside Sandpack's sandboxed cross-origin iframe.

### 4.2 48-Hour Implementation Milestones
* **Hours 0–6 (Foundation & Data):** Initialize Vite + React + TS + Tailwind + shadcn/ui. Define `schema.ts`, `taxonomy.ts`, `storage.ts`, and `telemetry.ts`. Run the seeding script to populate at least 50 MCQs and 15 auto-graded coding challenges (10 JS utilities + 5 React UI components).
* **Hours 6–16 (Assessment Engines):** Build the MCQ Arena with keyboard navigation and timer. Build the Split-Pane Coding Workspace integrating `react-resizable-panels`, `SandpackCodeEditor`, `SandpackPreview`, and `SandpackTests` with custom test-result event listeners.
* **Hours 16–24 (Solution Drawer & Telemetry Loop):** Wire the gated Solution & Study Drawer below both assessment modes. Connect submission events to `telemetry.ts` to dynamically recalculate `TagTelemetry`.
* **Hours 24–36 (Dashboard & Weakness Drill):** Build the Diagnostic Dashboard (readiness score, concept mastery bars, weak-spot drill launcher) and filterable Question Bank table.
* **Hours 36–48 (Polish & Dogfooding):** Verify every Sandpack test suite passes against its reference solution, refine keyboard shortcuts, test JSON export/import, and run the first live Weakness Drill.