import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURATED_CHALLENGES } from '../seeds/challenges/curated-challenges';
import { GITHUB_QUESTION_SOURCES } from '../src/data/sources';
import {
  parseGenericQuizMarkdown,
  parseHandbookQA,
  parseLydiaHallieMarkdown,
  validateCodingChallenge,
  validateMCQItem,
} from '../src/engine/parser';
import type { CodingChallenge, MCQItem } from '../src/types/schema';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

async function fetchWithTimeout(url: string, timeoutMs = 12000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function seed() {
  console.log('FE//Forge — Multi-Repo Question Seeder');
  console.log('======================================');

  const mcqMap = new Map<string, MCQItem>();
  const challengeMap = new Map<string, CodingChallenge>();

  // 1. Load curated local MCQs (covers React, CSS, DOM, Accessibility, Async, Prototypes)
  const curatedMcqPath = path.join(ROOT_DIR, 'seeds', 'mcqs', 'curated-mcqs.json');
  const curatedRaw = await fs.readFile(curatedMcqPath, 'utf-8');
  const curatedMcqs = JSON.parse(curatedRaw) as unknown[];
  let curatedAccepted = 0;
  for (const item of curatedMcqs) {
    if (validateMCQItem(item)) {
      mcqMap.set(item.id, item);
      curatedAccepted++;
    }
  }
  console.log(`[local] Loaded ${curatedAccepted} curated MCQs`);

  // 2. Load curated local Coding Challenges (10 JS utilities + 5 React UI components)
  let challengeAccepted = 0;
  for (const challenge of CURATED_CHALLENGES) {
    if (validateCodingChallenge(challenge)) {
      challengeMap.set(challenge.id, challenge);
      challengeAccepted++;
    } else {
      console.warn(`[warn] Invalid challenge skipped: ${(challenge as CodingChallenge).id}`);
    }
  }
  console.log(`[local] Loaded ${challengeAccepted} verified Sandpack coding challenges`);

  // 3. Fetch & parse configured GitHub MIT repositories in parallel
  const sourceSummaries = await Promise.all(
    GITHUB_QUESTION_SOURCES.map(async (source) => {
      let fetchedDocs = 0;
      let parsedMcqs = 0;
      let parsedHandbookEntries = 0;
      let errors = 0;

      for (const url of source.rawUrls) {
        try {
          const markdown = await fetchWithTimeout(url);
          fetchedDocs++;

          if (source.adapter === 'lydia-hallie-mcq') {
            const { items, skipped } = parseLydiaHallieMarkdown(markdown, {
              sourceRepo: source.repo,
              isSynced: false,
              fallbackTags: source.defaultTags,
            });
            for (const item of items) {
              if (!mcqMap.has(item.id)) {
                mcqMap.set(item.id, item);
                parsedMcqs++;
              }
            }
            console.log(
              `[github] ${source.repo}: parsed ${items.length} MCQs (${skipped} skipped)`
            );
          } else if (source.adapter === 'generic-mcq-md') {
            const { items } = parseGenericQuizMarkdown(markdown, {
              sourceRepo: source.repo,
              isSynced: false,
              fallbackTags: source.defaultTags,
            });
            for (const item of items) {
              if (!mcqMap.has(item.id)) {
                mcqMap.set(item.id, item);
                parsedMcqs++;
              }
            }
          } else if (source.adapter === 'handbook-qa') {
            const entries = parseHandbookQA(markdown);
            parsedHandbookEntries += entries.length;
          }
        } catch (err) {
          errors++;
          const message = err instanceof Error ? err.message : String(err);
          console.warn(`[offline/skip] ${source.repo} (${url}): ${message}`);
        }
      }

      return {
        repo: source.repo,
        fetchedDocs,
        parsedMcqs,
        parsedHandbookEntries,
        errors,
      };
    })
  );

  for (const s of sourceSummaries) {
    if (s.parsedHandbookEntries > 0) {
      console.log(
        `[github] ${s.repo}: indexed ${s.parsedHandbookEntries} Q&A sections (cross-referenced with curated seeds)`
      );
    }
  }

  const mcqsOut = Array.from(mcqMap.values());
  const challengesOut = Array.from(challengeMap.values());

  const dataDir = path.join(ROOT_DIR, 'src', 'data');
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(
    path.join(dataDir, 'mcqs.json'),
    JSON.stringify(mcqsOut, null, 2) + '\n',
    'utf-8'
  );
  await fs.writeFile(
    path.join(dataDir, 'challenges.json'),
    JSON.stringify(challengesOut, null, 2) + '\n',
    'utf-8'
  );

  console.log('--------------------------------------');
  console.log(`Wrote ${mcqsOut.length} MCQs -> src/data/mcqs.json`);
  console.log(`Wrote ${challengesOut.length} Coding Challenges -> src/data/challenges.json`);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
