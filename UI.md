# UI Design & Agent Prompt Spec

## 1. Visual Aesthetic & Design System

### 1.1 Aesthetic Direction
**"Focused Technical IDE"** — Dark-mode-first engineering environment modeled after **Linear**, **Raycast**, and **GreatFrontEnd**. High information density without clutter, crisp `1px` structural borders, subtle surface elevation instead of heavy drop shadows, and zero marketing fluff.

### 1.2 Color Tokens (Tailwind / CSS Variables)
| Token Role | Hex | Tailwind Equivalent | Usage |
| :--- | :--- | :--- | :--- |
| **App Canvas** | `#09090B` | `bg-zinc-950` | Primary viewport background |
| **Elevated Surface** | `#111114` | `bg-zinc-900/90` | Cards, editor panes, drawers |
| **Subtle Surface** | `#18181B` | `bg-zinc-900` | Table headers, code snippet containers, hover states |
| **Border Hairline** | `#27272A` | `border-zinc-800` | Panel dividers, card outlines, inputs |
| **Primary Accent** | `#6366F1` | `indigo-500` | Primary CTAs (`Run Tests`, `Start Weakness Drill`), active tabs |
| **Pass / Mastered** | `#10B981` | `emerald-500` | Passing unit tests, mastery >= 75% |
| **Warning / Shaky** | `#F59E0B` | `amber-500` | Moderate mastery (50%–74%), timer warning |
| **Fail / Weak Spot** | `#EF4444` | `rose-500` | Failing unit tests, weak concept (< 50%) |
| **Text Primary** | `#FAFAFA` | `text-zinc-50` | Headings, active labels, question prompts |
| **Text Secondary** | `#A1A1AA` | `text-zinc-400` | Metadata, table columns, descriptions |

### 1.3 Typography
* **UI & Prose:** `Inter` or `Geist Sans` (`14px` base body, tight tracking `-0.01em` on headings).
* **Code, Timers & Telemetry Numbers:** `JetBrains Mono` (`13px` editor/snippets, `tabular-nums` on all timers and percentages).

---

## 2. Screen Layouts & Wireframe Architecture

### 2.1 Persistent Top Navigation Bar (`48px` height)
* **Left:** App wordmark (`FE//FORGE` or `FrontendBench`) + 3 primary view tabs:
  1. `Dashboard` (Telemetry & Weaknesses)
  2. `Question Bank` (Full filterable catalog)
  3. `Weakness Drill` (Instant adaptive queue)
* **Right:**
  * **Readiness Pill:** Compact badge showing overall score (e.g., `Readiness: 68%`).
  * **Data Backup Icon Buttons:** `Export JSON` / `Import JSON`.

### 2.2 Screen 1: Diagnostic & Weakness Dashboard
* **Row 1 — 4-Column KPI Strip:**
  1. **Overall Readiness:** Large tabular percentage + delta badge.
  2. **Critical Weak Spot:** Lowest-scoring concept tag name + mastery bar + quick `Drill` link.
  3. **Solved Breakdown:** `MCQs: X/Y` and `Coding: X/Y`.
  4. **Untested Blind Spots:** Count of concept tags with `0` attempts.
* **Row 2 — 2-Column Asymmetric Split (`65% / 35%`):**
  * **Left (`Concept Mastery Matrix`):** Interactive list of all 9 frontend concept tags. Each row displays the tag label, horizontal progress bar color-coded by mastery (`rose` / `amber` / `emerald`), exact percentage, `last practiced` relative timestamp, and a hover `Practice Tag ->` button.
  * **Right (`Adaptive Weakness Drill Card`):** High-contrast card with subtle indigo border highlighting the top 3 weak concepts detected, a session length selector (`5 Questions` / `10 Questions`), and a full-width primary CTA: **`Launch Weakness Drill`**.
* **Row 3 — Recent Attempts Log:** Compact 5-row table showing recent questions, pass/fail status, duration, and a `Retry` action.

### 2.3 Screen 2: Question Bank Explorer
* **Filter Toolbar:** Search input + multi-select dropdowns for **Mode** (`All`, `MCQ`, `JS Utility`, `UI Component`), **Difficulty** (`Easy`, `Medium`, `Hard`), **Concept Tag**, and **Status** (`All`, `Unsolved`, `Needs Review`, `Mastered`).
* **Data Table:** Clean full-width rows with columns: `Status Icon`, `Title`, `Type Badge`, `Concept Tags (pills)`, `Difficulty`, `Est. Time`, and `Action` (`Solve` / `Review`).

### 2.4 Screen 3: MCQ & Output Prediction Arena
* **Layout:** Centered single-column container (`max-w-[780px]`, vertical padding `32px`) with a top breadcrumb bar (`<- Back to Bank`, `Question 3 of 10`, live `01:14` countdown pill).
* **Question Card:**
  * Header with difficulty badge and concept tag pills.
  * Problem prompt + dark-themed syntax-highlighted code block with line numbers.
  * **4 Interactive Option Cards:** Stacked vertically, labeled `A`–`D` (with subtle `[1]`–`[4]` keycap hints). On submit, the selected wrong option highlights in `rose-500/15` with a `rose-500` border, and the correct option highlights in `emerald-500/15` with an `emerald-500` border.
* **Below-the-Fold Solution & Study Drawer:** Smoothly expands directly beneath the options upon submission, revealing the **Explanation**, **Key Gotcha**, and clickable **MDN / React Docs** resource cards, plus a sticky **`Next Question ->`** button.

### 2.5 Screen 4: Split-Pane Coding & UI Build Workspace
* **Layout:** Full-viewport height (`calc(100vh - 48px)`), zero outer page scroll, divided by `react-resizable-panels`:
  * **Left Pane (`40%` default width) — Problem & Editorial Panel:**
    * Sticky sub-tabs: `Description` | `Editorial & Study Materials` (shows a lock icon until tests pass or `Reveal Solution` is clicked).
    * Scrollable body containing problem title, difficulty/tag badges, markdown specification, bulleted acceptance criteria, and (once unlocked) the reference code block, complexity breakdown, and curated study links.
  * **Right Pane (`60%` default width) — Vertical Split (`60% Top / 40% Bottom`):**
    * **Top Pane (Code Editor):** File tabs (`/index.js`, `/styles.css`, `/index.test.js` with read-only badge) + `SandpackCodeEditor` with line numbers and active-line highlight.
    * **Action Toolbar (`44px` bar between top and bottom panes):** `Reset Code`, `Reveal Solution`, `Run Tests` (secondary button), and **`Submit Solution`** (primary indigo button).
    * **Bottom Pane (Execution & Verification):**
      * Tabs: `Test Suites` (shows live Jest `PASS` / `FAIL` badges per `it(...)` block with assertion diff details), `Live Preview` (for UI component builds), and `Console`.

---

## 3. Copy-Pasteable Master Prompt for UI / Antigravity Agents

Copy the block below directly into your UI generation agent or Antigravity's planning prompt to scaffold the complete interface and interactive state:

```text
Build a production-grade, dark-mode-first frontend technical interview preparation and diagnostic web application called "FE//Forge" using React, TypeScript, Tailwind CSS, shadcn/ui, lucide-react, react-resizable-panels, and @codesandbox/sandpack-react.

### Visual & Design System
- Aesthetic: Focused Technical IDE (inspired by Linear, Raycast, and GreatFrontEnd).
- Colors: Zinc-950 (#09090B) canvas, Zinc-900 (#111114) elevated cards/panes, crisp 1px Zinc-800 (#27272A) borders, Indigo-500 (#6366F1) primary accent, Emerald-500 for passing tests/mastery, Amber-500 for warnings, Rose-500 for failing tests/weak spots.
- Typography: Inter/Geist Sans for UI and JetBrains Mono (with tabular-nums) for all code blocks, timers, and mastery percentages.

### Core Views & Navigation
Include a persistent 48px top navbar with the brand logo, 3 navigation tabs ("Dashboard", "Question Bank", "Weakness Drill"), an overall "Readiness %" pill badge, and "Export JSON" / "Import JSON" buttons for localStorage progress backup.

1. **Diagnostic & Weakness Dashboard:**
   - Top 4-card KPI strip: Overall Readiness %, Critical Weak Spot (lowest concept score), Solved Count (MCQs vs Coding), and Untested Concepts count.
   - Main 2-column split (65% / 35%):
     - Left: "Concept Mastery Matrix" listing 9 frontend concepts (Closures & Scope, Event Loop & Async, Prototypes & this, JS Polyfills, React Hooks & State, Rendering & Perf, DOM & Events, CSS Layout, Accessibility) with color-coded progress bars, percentage scores, last practiced timestamps, and a quick "Drill" action per row.
     - Right: "Adaptive Weakness Drill" card highlighting the user's top 3 weakest concepts, a session size toggle (5 or 10 questions), and a primary "Launch Weakness Drill" CTA button.
   - Bottom: Compact table of Recent Attempts with pass/fail badges and retry buttons.

2. **Question Bank Explorer:**
   - Filter toolbar with search input and dropdowns for Mode (All, MCQ, JS Utility, UI Component), Difficulty (Easy, Medium, Hard), Concept Tag, and Status (Unsolved, Needs Review, Mastered).
   - Clean, high-density data table displaying status icon, title, mode badge, concept tag pills, difficulty, target time, and a "Solve" button.

3. **MCQ & Output Prediction Arena:**
   - Centered single-column layout (max-w-3xl) with breadcrumb header, question progress counter, and live countdown timer.
   - Question card with difficulty/concept badges, markdown prompt, syntax-highlighted code snippet, and 4 interactive option cards supporting keyboard shortcuts (1-4 to select, Enter to submit).
   - Submitting reveals color-coded correct/incorrect states and smoothly expands a "Solution & Study Materials" drawer directly below with a detailed explanation, key gotcha callout, and clickable MDN/React Docs resource cards.

4. **Split-Pane Coding & UI Build Workspace:**
   - Full-viewport workspace (`calc(100vh - 48px)`) built with `react-resizable-panels`.
   - Left Panel (40%): Sticky tabs for "Description" and "Editorial & Study Materials" (locked with a padlock icon until all unit tests pass or "Reveal Solution" is clicked).
   - Right Panel (60%), vertically split:
     - Top (60%): Multi-file `SandpackCodeEditor` with file tabs (`/index.js`, `/styles.css`, read-only `/index.test.js`).
     - Middle Action Bar: "Reset Code", "Reveal Solution", "Run Tests", and primary "Submit Solution" button.
     - Bottom (40%): Tabbed panel switching between "Test Suites" (displaying individual Jest test case pass/fail rows via `SandpackTests`), "Live Preview" (`SandpackPreview`), and "Console" (`SandpackConsole`).

### Architecture & Seed Data
- Persist all attempts, saved code, and concept mastery scores in `localStorage` using an exponential moving average formula that automatically lowers mastery scores on failed tests/MCQs and powers the Weakness Drill queue.
- Include realistic mock seed data right out of the box (at least 6 rich MCQs with code snippets and 4 complete Sandpack coding challenges with working Jest unit tests: `debounce`, `Promise.all`, an accessible React `Tabs` component, and `deepEqual`) so the entire app is immediately interactive and testable.
```