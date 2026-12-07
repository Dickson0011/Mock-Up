import { ALL_CONCEPT_TAGS, CONCEPT_TAXONOMY, TAXONOMY_MAP } from '@/data/taxonomy';
import type {
  CodingChallenge,
  ConceptTag,
  Difficulty,
  MCQItem,
  StudyResource,
} from '@/types/schema';

export function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function slugifySource(source: string): string {
  return source
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}

export function createDeterministicId(prefix: string, uniqueSeed: string): string {
  const normalized = uniqueSeed.replace(/\s+/g, ' ').trim().toLowerCase();
  return `${slugifySource(prefix)}-${fnv1aHash(normalized)}`;
}

export function inferConceptTags(
  text: string,
  fallbackTags: ConceptTag[] = ['js-builtins-polyfills']
): ConceptTag[] {
  const lower = text.toLowerCase();
  const scored = CONCEPT_TAXONOMY.map((entry) => {
    let score = 0;
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) {
        score += kw.length > 5 ? 2 : 1;
      }
    }
    return { tag: entry.tag, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return fallbackTags.slice(0, 3);
  }
  return scored.slice(0, 3).map((s) => s.tag);
}

export function inferDifficulty(text: string, codeLength = 0): Difficulty {
  const lower = text.toLowerCase();
  const hardSignals = [
    'microtask',
    'symbol',
    'proxy',
    'generator',
    'weakmap',
    'prototype chain',
    'reconciliation',
    'fiber',
    'stacking context',
    'focus trap',
    'memoiz',
    'curry',
  ];
  const easySignals = ['typeof', 'const ', 'let ', '===', 'array.length', 'flexbox', 'alt='];

  if (codeLength > 380 || hardSignals.some((s) => lower.includes(s))) {
    return 'hard';
  }
  if (codeLength < 140 && easySignals.some((s) => lower.includes(s))) {
    return 'easy';
  }
  return 'medium';
}

export function getResourcesForTags(tags: ConceptTag[]): StudyResource[] {
  const seen = new Set<string>();
  const resources: StudyResource[] = [];
  for (const tag of tags) {
    const entry = TAXONOMY_MAP[tag];
    if (!entry) continue;
    for (const res of entry.defaultResources) {
      if (!seen.has(res.url)) {
        seen.add(res.url);
        resources.push(res);
      }
    }
  }
  return resources.slice(0, 3);
}

function normalizeCodeFenceLanguage(
  rawLang?: string
): 'javascript' | 'typescript' | 'jsx' | 'css' {
  const lang = (rawLang || '').trim().toLowerCase();
  if (lang === 'ts' || lang === 'typescript') return 'typescript';
  if (lang === 'jsx' || lang === 'tsx') return 'jsx';
  if (lang === 'css') return 'css';
  return 'javascript';
}

function cleanMarkdownText(raw: string): string {
  return raw
    .replace(/<\/?p>/gi, '')
    .replace(/<\/?b>/gi, '**')
    .replace(/<\/?code>/gi, '`')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function validateMCQItem(item: unknown): item is MCQItem {
  if (!item || typeof item !== 'object') return false;
  const q = item as Partial<MCQItem>;
  if (typeof q.id !== 'string' || !q.id.trim()) return false;
  if (q.type !== 'mcq') return false;
  if (typeof q.title !== 'string' || !q.title.trim()) return false;
  if (!['easy', 'medium', 'hard'].includes(String(q.difficulty))) return false;
  if (
    !Array.isArray(q.tags) ||
    q.tags.length < 1 ||
    q.tags.length > 3 ||
    !q.tags.every((t) => ALL_CONCEPT_TAGS.includes(t))
  ) {
    return false;
  }
  if (typeof q.targetSeconds !== 'number' || q.targetSeconds <= 0) return false;
  if (typeof q.promptMarkdown !== 'string' || !q.promptMarkdown.trim()) return false;
  if (!Array.isArray(q.options) || q.options.length !== 4) return false;
  if (q.options.some((opt) => typeof opt !== 'string' || !opt.trim())) return false;
  if (![0, 1, 2, 3].includes(Number(q.correctIndex))) return false;
  if (typeof q.explanationMarkdown !== 'string' || !q.explanationMarkdown.trim()) return false;
  if (!Array.isArray(q.studyResources)) return false;
  return true;
}

export function validateCodingChallenge(item: unknown): item is CodingChallenge {
  if (!item || typeof item !== 'object') return false;
  const c = item as Partial<CodingChallenge>;
  if (typeof c.id !== 'string' || !c.id.trim()) return false;
  if (c.type !== 'coding') return false;
  if (c.subtype !== 'js-utility' && c.subtype !== 'ui-component') return false;
  if (typeof c.title !== 'string' || !c.title.trim()) return false;
  if (!['easy', 'medium', 'hard'].includes(String(c.difficulty))) return false;
  if (
    !Array.isArray(c.tags) ||
    c.tags.length < 1 ||
    c.tags.length > 3 ||
    !c.tags.every((t) => ALL_CONCEPT_TAGS.includes(t))
  ) {
    return false;
  }
  if (typeof c.targetMinutes !== 'number' || c.targetMinutes <= 0) return false;
  if (typeof c.promptMarkdown !== 'string' || !c.promptMarkdown.trim()) return false;
  if (!Array.isArray(c.requirements) || c.requirements.length === 0) return false;
  if (c.template !== 'vanilla' && c.template !== 'react') return false;
  if (!c.starterFiles || typeof c.starterFiles !== 'object') return false;
  if (!c.testFile || typeof c.testFile.path !== 'string' || typeof c.testFile.code !== 'string') {
    return false;
  }
  if (!c.solutionFiles || typeof c.solutionFiles !== 'object') return false;
  if (typeof c.explanationMarkdown !== 'string' || !c.explanationMarkdown.trim()) return false;
  if (typeof c.complexityNotes !== 'string') return false;
  if (!Array.isArray(c.studyResources)) return false;
  return true;
}

/**
 * Parses lydiahallie/javascript-questions formatted Markdown into validated MCQItems.
 */
export function parseLydiaHallieMarkdown(
  markdown: string,
  options: {
    sourceRepo?: string;
    isSynced?: boolean;
    limit?: number;
    fallbackTags?: ConceptTag[];
  } = {}
): { items: MCQItem[]; skipped: number } {
  const {
    sourceRepo = 'lydiahallie/javascript-questions',
    isSynced = false,
    limit,
    fallbackTags = ['js-builtins-polyfills'],
  } = options;

  const blocks = markdown.split(/^######\s+\d+\.\s+/m).slice(1);
  const items: MCQItem[] = [];
  let skipped = 0;

  for (const block of blocks) {
    if (limit && items.length >= limit) break;

    const lines = block.replace(/\r\n/g, '\n').split('\n');
    const rawTitle = (lines[0] || '').trim();
    if (!rawTitle) {
      skipped++;
      continue;
    }

    // Extract code snippet if present before options
    const detailsStartIdx = block.indexOf('<details');
    if (detailsStartIdx === -1) {
      skipped++;
      continue;
    }

    const bodyBeforeDetails = block.slice(rawTitle.length, detailsStartIdx);
    const codeMatch = bodyBeforeDetails.match(/```(\w*)\n([\s\S]*?)```/);
    const codeSnippet = codeMatch
      ? {
          language: normalizeCodeFenceLanguage(codeMatch[1]),
          code: codeMatch[2].trim(),
        }
      : undefined;

    // Extract options - A: ..., - B: ..., - C: ..., - D: ...
    const optionLines = Array.from(
      bodyBeforeDetails.matchAll(/^-\s+([A-D]):\s+(.+)$/gm)
    );
    if (optionLines.length !== 4) {
      skipped++;
      continue;
    }

    const letters = optionLines.map((m) => m[1]);
    if (letters.join('') !== 'ABCD') {
      skipped++;
      continue;
    }
    const parsedOptions = optionLines.map((m) => m[2].trim()) as [
      string,
      string,
      string,
      string,
    ];

    // Extract answer & explanation inside <details>
    const detailsBody = block.slice(detailsStartIdx);
    const answerMatch = detailsBody.match(/####\s*Answer:\s*([A-D])/i);
    if (!answerMatch) {
      skipped++;
      continue;
    }
    const answerLetter = answerMatch[1].toUpperCase();
    const correctIndex = ['A', 'B', 'C', 'D'].indexOf(answerLetter) as 0 | 1 | 2 | 3;

    const explanationRaw = detailsBody
      .replace(/<details>[\s\S]*?####\s*Answer:\s*[A-D]\s*/i, '')
      .replace(/<\/details>[\s\S]*$/i, '')
      .trim();

    const explanationMarkdown = cleanMarkdownText(explanationRaw);
    if (!explanationMarkdown) {
      skipped++;
      continue;
    }

    const promptBody = bodyBeforeDetails
      .replace(/```[\s\S]*?```/, '')
      .replace(/^-\s+[A-D]:\s+.+$/gm, '')
      .trim();
    const promptMarkdown = promptBody ? `${rawTitle}\n\n${promptBody}` : rawTitle;

    const classificationText = `${rawTitle} ${codeSnippet?.code ?? ''} ${explanationMarkdown}`;
    const tags = inferConceptTags(classificationText, fallbackTags);
    const difficulty = inferDifficulty(classificationText, codeSnippet?.code.length ?? 0);

    const candidate: MCQItem = {
      id: createDeterministicId('lh-js', `${rawTitle}|${codeSnippet?.code ?? ''}`),
      type: 'mcq',
      title: rawTitle.length > 90 ? `${rawTitle.slice(0, 87)}...` : rawTitle,
      difficulty,
      tags,
      targetSeconds: difficulty === 'hard' ? 120 : difficulty === 'medium' ? 90 : 60,
      promptMarkdown,
      ...(codeSnippet ? { codeSnippet } : {}),
      options: parsedOptions,
      correctIndex,
      explanationMarkdown,
      studyResources: getResourcesForTags(tags),
      sourceRepo,
      ...(isSynced ? { isSynced: true } : {}),
    };

    if (validateMCQItem(candidate)) {
      items.push(candidate);
    } else {
      skipped++;
    }
  }

  return { items, skipped };
}

/**
 * Parses generic Markdown multiple-choice blocks separated by `---` or `###` headings.
 * Supports `- [x] A) ...` / `- [ ] B) ...` or `- A) ...` + `Answer: B`.
 */
export function parseGenericQuizMarkdown(
  markdown: string,
  options: {
    sourceRepo: string;
    isSynced?: boolean;
    fallbackTags?: ConceptTag[];
  }
): { items: MCQItem[]; skipped: number } {
  const { sourceRepo, isSynced = false, fallbackTags = ['js-builtins-polyfills'] } = options;
  const sections = markdown
    .replace(/\r\n/g, '\n')
    .split(/\n---+\n|\n(?=###\s+)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  const items: MCQItem[] = [];
  let skipped = 0;

  for (const section of sections) {
    const titleMatch = section.match(/^(?:#{2,6}\s+|\*\*Q:\s*)(.+?)(?:\*\*)?\n/);
    const rawTitle = titleMatch ? titleMatch[1].trim() : section.split('\n')[0].replace(/^#+\s*/, '').trim();
    if (!rawTitle) {
      skipped++;
      continue;
    }

    const codeMatch = section.match(/```(\w*)\n([\s\S]*?)```/);
    const codeSnippet = codeMatch
      ? {
          language: normalizeCodeFenceLanguage(codeMatch[1]),
          code: codeMatch[2].trim(),
        }
      : undefined;

    const checkboxMatches = Array.from(
      section.matchAll(/^-\s+\[([ xX])\]\s*(?:[A-D][).:]\s*)?(.+)$/gm)
    );
    const letterMatches = Array.from(
      section.matchAll(/^(?:-\s+)?([A-D])[).:]\s+(.+)$/gm)
    );

    let parsedOptions: [string, string, string, string] | null = null;
    let correctIndex: 0 | 1 | 2 | 3 | null = null;

    if (checkboxMatches.length === 4) {
      parsedOptions = checkboxMatches.map((m) => m[2].trim()) as [string, string, string, string];
      const idx = checkboxMatches.findIndex((m) => m[1].toLowerCase() === 'x');
      if (idx >= 0 && idx <= 3) correctIndex = idx as 0 | 1 | 2 | 3;
    } else if (letterMatches.length === 4) {
      parsedOptions = letterMatches.map((m) => m[2].trim()) as [string, string, string, string];
      const ans = section.match(/(?:Correct\s+)?Answer:\s*([A-D])/i);
      if (ans) {
        const idx = ['A', 'B', 'C', 'D'].indexOf(ans[1].toUpperCase());
        if (idx >= 0) correctIndex = idx as 0 | 1 | 2 | 3;
      }
    }

    if (!parsedOptions || correctIndex === null) {
      skipped++;
      continue;
    }

    const detailsMatch = section.match(/<details>[\s\S]*?<\/details>/i);
    const explanationRaw = detailsMatch
      ? detailsMatch[0]
          .replace(/<summary>[\s\S]*?<\/summary>/i, '')
          .replace(/<\/?details>/gi, '')
          .replace(/(?:Correct\s+)?Answer:\s*[A-D]/i, '')
      : 'Review the core frontend behavior described in the study resources below.';

    const explanationMarkdown = cleanMarkdownText(explanationRaw) || 'Review the explanation and study references.';
    const tags = inferConceptTags(`${rawTitle} ${codeSnippet?.code ?? ''} ${explanationMarkdown}`, fallbackTags);
    const difficulty = inferDifficulty(`${rawTitle} ${codeSnippet?.code ?? ''}`, codeSnippet?.code.length ?? 0);

    const candidate: MCQItem = {
      id: createDeterministicId(sourceRepo, `${rawTitle}|${codeSnippet?.code ?? ''}`),
      type: 'mcq',
      title: rawTitle.length > 90 ? `${rawTitle.slice(0, 87)}...` : rawTitle,
      difficulty,
      tags,
      targetSeconds: difficulty === 'hard' ? 120 : difficulty === 'medium' ? 90 : 60,
      promptMarkdown: rawTitle,
      ...(codeSnippet ? { codeSnippet } : {}),
      options: parsedOptions,
      correctIndex,
      explanationMarkdown,
      studyResources: getResourcesForTags(tags),
      sourceRepo,
      ...(isSynced ? { isSynced: true } : {}),
    };

    if (validateMCQItem(candidate)) {
      items.push(candidate);
    } else {
      skipped++;
    }
  }

  return { items, skipped };
}

export interface HandbookQAEntry {
  title: string;
  answerMarkdown: string;
  codeSnippet?: {
    language: 'javascript' | 'typescript' | 'jsx' | 'css';
    code: string;
  };
}

/**
 * Extracts structured Q&A items from handbook-style repos (sudheerj/*, front-end-interview-handbook)
 * for build-time indexing and verification.
 */
export function parseHandbookQA(markdown: string): HandbookQAEntry[] {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const sections = normalized.split(/\n(?=###\s+|\d+\.\s+###\s+)/);
  const entries: HandbookQAEntry[] = [];

  for (const section of sections) {
    const headingMatch = section.match(/^(?:\d+\.\s+)?###\s+(.+)\n([\s\S]+)$/);
    if (!headingMatch) continue;
    const title = headingMatch[1].replace(/^\d+\.\s*/, '').trim();
    const body = headingMatch[2].trim();
    if (!title || body.length < 30) continue;

    const codeMatch = body.match(/```(\w*)\n([\s\S]*?)```/);
    entries.push({
      title,
      answerMarkdown: body,
      ...(codeMatch
        ? {
            codeSnippet: {
              language: normalizeCodeFenceLanguage(codeMatch[1]),
              code: codeMatch[2].trim(),
            },
          }
        : {}),
    });
  }

  return entries;
}

export function parseJsonPack(
  rawJson: string,
  options: { sourceRepo?: string; isSynced?: boolean } = {}
): { mcqs: MCQItem[]; challenges: CodingChallenge[]; skipped: number } {
  const { sourceRepo = 'custom-json-pack', isSynced = true } = options;
  const parsed = JSON.parse(rawJson) as
    | unknown[]
    | { mcqs?: unknown[]; challenges?: unknown[] };

  const rawMcqs = Array.isArray(parsed)
    ? parsed.filter((x) => (x as { type?: string })?.type === 'mcq')
    : Array.isArray(parsed?.mcqs)
      ? parsed.mcqs
      : [];
  const rawChallenges = Array.isArray(parsed)
    ? parsed.filter((x) => (x as { type?: string })?.type === 'coding')
    : Array.isArray(parsed?.challenges)
      ? parsed.challenges
      : [];

  const mcqs: MCQItem[] = [];
  const challenges: CodingChallenge[] = [];
  let skipped = 0;

  for (const item of rawMcqs) {
    const candidate = {
      ...(item as Record<string, unknown>),
      sourceRepo: (item as { sourceRepo?: string }).sourceRepo ?? sourceRepo,
      ...(isSynced ? { isSynced: true } : {}),
    };
    if (validateMCQItem(candidate)) {
      mcqs.push(candidate);
    } else {
      skipped++;
    }
  }

  for (const item of rawChallenges) {
    const candidate = {
      ...(item as Record<string, unknown>),
      sourceRepo: (item as { sourceRepo?: string }).sourceRepo ?? sourceRepo,
      ...(isSynced ? { isSynced: true } : {}),
    };
    if (validateCodingChallenge(candidate)) {
      challenges.push(candidate);
    } else {
      skipped++;
    }
  }

  return { mcqs, challenges, skipped };
}
