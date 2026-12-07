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
  sourceRepo?: string;
  isSynced?: boolean;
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
  starterFiles: Record<string, string>;
  testFile: {
    path: string;
    code: string;
    hidden?: boolean;
  };
  solutionFiles: Record<string, string>;
  explanationMarkdown: string;
  complexityNotes: string;
  studyResources: StudyResource[];
  sourceRepo?: string;
  isSynced?: boolean;
}

export type QuestionItem = MCQItem | CodingChallenge;

export interface AttemptRecord {
  questionId: string;
  questionType: 'mcq' | 'coding';
  tags: ConceptTag[];
  timestamp: number;
  durationSeconds: number;
  passed: boolean;
  scoreRatio: number; // 0.0 to 1.0
  usedSolutionReveal: boolean;
  lastSavedCode?: Record<string, string>;
}

export interface TagTelemetry {
  tag: ConceptTag;
  label: string;
  masteryScore: number; // 0 - 100
  attemptsCount: number;
  passedCount: number;
  lastPracticedAt: number | null;
}

export interface UserProfile {
  name: string;
  targetLevel: 'mid' | 'senior' | 'staff';
  targetDate: string | null; // ISO date string or null for self-paced
  focusTrack: 'balanced' | 'react-ui' | 'js-internals';
  dailyGoalQuestions: number; // e.g. 5, 10, 15
  onboardingCompleted: boolean;
}

export interface DailyProgress {
  dateKey: string; // YYYY-MM-DD
  completedIds: string[];
}

export interface AppStorageState {
  version: 1;
  attempts: AttemptRecord[];
  tagStats: Record<ConceptTag, TagTelemetry>;
  bookmarkedIds: string[];
  profile: UserProfile;
  dailyActivity: Record<string, DailyProgress>;
  baselineScores: Partial<Record<ConceptTag, number>>;
}

export type SourceAdapterKind =
  | 'lydia-hallie-mcq'
  | 'generic-mcq-md'
  | 'handbook-qa'
  | 'json-pack';

export interface SyncSourceDefinition {
  id: string;
  name: string;
  repo: string;
  license: 'MIT';
  description: string;
  rawUrls: string[];
  adapter: SourceAdapterKind;
  defaultTags: ConceptTag[];
  runtimeSyncSupported: boolean;
}

export interface SyncSourceResult {
  sourceId: string;
  sourceName: string;
  fetchedCount: number;
  addedCount: number;
  updatedCount: number;
  skippedInvalid: number;
  syncedAt: number;
  error?: string;
}

export interface SyncedBankCache {
  version: 1;
  lastSyncedAt: number | null;
  mcqs: MCQItem[];
  challenges: CodingChallenge[];
  sourceResults: Record<string, SyncSourceResult>;
}

export interface TestCaseResult {
  name: string;
  status: 'pass' | 'fail';
  error?: string;
}

export interface TestExecutionResult {
  passedCount: number;
  totalCount: number;
  failedTestNames: string[];
  testCases: TestCaseResult[];
}
