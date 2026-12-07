import { describe, expect, it } from 'vitest';
import {
  createDeterministicId,
  parseGenericQuizMarkdown,
  parseJsonPack,
  parseLydiaHallieMarkdown,
} from '@/engine/parser';
import { mergeQuestionBanks, syncFromSource, createEmptySyncedCache } from '@/engine/sync';
import type { SyncSourceDefinition } from '@/types/schema';

const SAMPLE_LYDIA_HALLIE_MD = `
###### 1. What's the output?

\`\`\`javascript
function sayHi() {
  console.log(name);
  console.log(age);
  var name = 'Lydia';
  let age = 21;
}

sayHi();
\`\`\`

- A: \`Lydia\` and \`undefined\`
- B: \`Lydia\` and \`ReferenceError\`
- C: \`ReferenceError\` and \`21\`
- D: \`undefined\` and \`ReferenceError\`

<details><summary><b>Answer</b></summary>
<p>

#### Answer: D

Within the function, we first declare the \`name\` variable with the \`var\` keyword. This means that the variable gets hoisted.

</p>
</details>

---

###### 2. Malformed missing options

- A: Only one option
`;

const SAMPLE_GENERIC_MD = `
### Which CSS selector has the highest specificity?

- [ ] A) \`.nav-bar .menu-item\`
- [ ] B) \`ul li a\`
- [x] C) \`#main-menu\`
- [ ] D) \`[data-active="true"]\`

<details>
<summary>Answer</summary>
ID selectors carry a higher specificity weight than class or element selectors.
</details>
`;

describe('parser & sync engine', () => {
  it('parses Lydia Hallie Markdown and skips malformed entries', () => {
    const result = parseLydiaHallieMarkdown(SAMPLE_LYDIA_HALLIE_MD);
    expect(result.items).toHaveLength(1);
    expect(result.skipped).toBe(1);
    expect(result.items[0].correctIndex).toBe(3);
    expect(result.items[0].tags).toContain('closures-scope');
    expect(result.items[0].codeSnippet?.language).toBe('javascript');
  });

  it('generates stable deterministic IDs across parses', () => {
    const id1 = createDeterministicId('lh-js', "What's the output? | console.log(name);");
    const id2 = createDeterministicId('lh-js', "  What's  the output? | console.log(name); ");
    expect(id1).toBe(id2);
  });

  it('parses generic checkbox quiz Markdown', () => {
    const result = parseGenericQuizMarkdown(SAMPLE_GENERIC_MD, {
      sourceRepo: 'custom/css-quiz',
      fallbackTags: ['css-layout-cascade'],
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].correctIndex).toBe(2);
    expect(result.items[0].tags).toContain('css-layout-cascade');
  });

  it('parses valid JSON pack items and rejects invalid ones', () => {
    const valid = parseJsonPack(
      JSON.stringify({
        mcqs: [
          {
            id: 'pack-1',
            type: 'mcq',
            title: 'Pack Q1',
            difficulty: 'easy',
            tags: ['dom-events'],
            targetSeconds: 60,
            promptMarkdown: 'What bubbles?',
            options: ['focus', 'click', 'blur', 'load'],
            correctIndex: 1,
            explanationMarkdown: 'click bubbles.',
            studyResources: [],
          },
          { id: 'bad-1', type: 'mcq' },
        ],
      })
    );
    expect(valid.mcqs).toHaveLength(1);
    expect(valid.skipped).toBe(1);
  });

  it('merges and syncs sources cleanly without dropping on error', async () => {
    const source: SyncSourceDefinition = {
      id: 'test-lh',
      name: 'Test LH',
      repo: 'lydiahallie/javascript-questions',
      license: 'MIT',
      description: 'Test',
      rawUrls: ['https://example.com/readme.md'],
      adapter: 'lydia-hallie-mcq',
      defaultTags: ['closures-scope'],
      runtimeSyncSupported: true,
    };

    const mockFetch = async () =>
      new Response(SAMPLE_LYDIA_HALLIE_MD, { status: 200 });

    const { cache, result } = await syncFromSource(
      source,
      createEmptySyncedCache(),
      mockFetch as unknown as typeof fetch
    );

    expect(result.error).toBeUndefined();
    expect(result.addedCount).toBe(1);
    expect(cache.mcqs).toHaveLength(1);

    const merged = mergeQuestionBanks<{ id: string }>(
      [{ id: 'bundled-1' }, { id: cache.mcqs[0].id }],
      cache.mcqs
    );
    expect(merged).toHaveLength(2);
  });
});
