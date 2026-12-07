import type { ConceptTag, StudyResource, TagTelemetry } from '@/types/schema';

export interface TaxonomyEntry {
  tag: ConceptTag;
  label: string;
  shortLabel: string;
  description: string;
  keywords: string[];
  defaultResources: StudyResource[];
}

export const CONCEPT_TAXONOMY: TaxonomyEntry[] = [
  {
    tag: 'closures-scope',
    label: 'Closures & Scope',
    shortLabel: 'Closures',
    description: 'Lexical scope, hoisting, TDZ, block bindings, and closure memory retention.',
    keywords: [
      'closure',
      'lexical',
      'hoist',
      'temporal dead zone',
      'tdz',
      'var ',
      'let ',
      'const ',
      'iife',
      'scope',
      'debounce',
      'throttle',
      'memoize',
      'curry',
    ],
    defaultResources: [
      {
        title: 'MDN: Closures',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures',
        source: 'MDN',
      },
      {
        title: 'MDN: Grammar and types (Scope & Hoisting)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Grammar_and_types',
        source: 'MDN',
      },
    ],
  },
  {
    tag: 'event-loop-async',
    label: 'Event Loop & Async',
    shortLabel: 'Event Loop',
    description: 'Call stack, microtask vs macrotask queues, Promises, async/await, and race conditions.',
    keywords: [
      'promise',
      'async',
      'await',
      'settimeout',
      'setinterval',
      'microtask',
      'macrotask',
      'event loop',
      'queue',
      'callback',
      'fetch',
      'abortcontroller',
    ],
    defaultResources: [
      {
        title: 'MDN: The Event Loop',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop',
        source: 'MDN',
      },
      {
        title: 'MDN: Using Promises',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises',
        source: 'MDN',
      },
    ],
  },
  {
    tag: 'prototypes-this',
    label: 'Prototypes & this',
    shortLabel: 'Prototypes',
    description: 'Prototype chain lookup, call/apply/bind, arrow functions, classes, and new binding.',
    keywords: [
      'prototype',
      '__proto__',
      'this',
      'bind(',
      'call(',
      'apply(',
      'class ',
      'constructor',
      'extends',
      'super(',
      'arrow function',
      'object.create',
    ],
    defaultResources: [
      {
        title: 'MDN: Inheritance and the prototype chain',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Inheritance_and_the_prototype_chain',
        source: 'MDN',
      },
      {
        title: 'MDN: this operator',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this',
        source: 'MDN',
      },
    ],
  },
  {
    tag: 'js-builtins-polyfills',
    label: 'JS Builtins & Polyfills',
    shortLabel: 'Polyfills',
    description: 'Array/Object methods, equality, coercion, Map/Set, Symbol, and implementing utility polyfills.',
    keywords: [
      'array.prototype',
      'reduce',
      'map(',
      'filter(',
      'flat',
      'clone',
      'deepequal',
      'object.assign',
      'object.keys',
      'symbol',
      'coercion',
      'typeof',
      'instanceof',
      'json.',
      'spread',
      'destructuring',
      'set(',
      'weakmap',
    ],
    defaultResources: [
      {
        title: 'MDN: JavaScript standard built-in objects',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects',
        source: 'MDN',
      },
      {
        title: 'MDN: Equality comparisons and sameness',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Equality_comparisons_and_sameness',
        source: 'MDN',
      },
    ],
  },
  {
    tag: 'react-hooks-state',
    label: 'React Hooks & State',
    shortLabel: 'React Hooks',
    description: 'useState batching, useEffect cleanup/deps, useRef, custom hooks, and controlled state.',
    keywords: [
      'usestate',
      'useeffect',
      'usereducer',
      'useref',
      'usecontext',
      'uselayouteffect',
      'react',
      'jsx',
      'component',
      'props',
      'controlled',
      'hook',
      'stale closure',
    ],
    defaultResources: [
      {
        title: 'React Docs: Built-in React Hooks',
        url: 'https://react.dev/reference/react/hooks',
        source: 'React Docs',
      },
      {
        title: 'React Docs: Synchronizing with Effects',
        url: 'https://react.dev/learn/synchronizing-with-effects',
        source: 'React Docs',
      },
    ],
  },
  {
    tag: 'react-rendering-perf',
    label: 'Rendering & Performance',
    shortLabel: 'Perf & Render',
    description: 'Reconciliation, keys, memoization, code-splitting, Core Web Vitals, and render batching.',
    keywords: [
      'usememo',
      'usecallback',
      'react.memo',
      're-render',
      'reconciliation',
      'key prop',
      'virtual dom',
      'suspense',
      'lazy',
      'concurrent',
      'transition',
      'lcp',
      'cls',
      'inp',
      'reflow',
      'repaint',
    ],
    defaultResources: [
      {
        title: 'React Docs: Render and Commit',
        url: 'https://react.dev/learn/render-and-commit',
        source: 'React Docs',
      },
      {
        title: 'Patterns.dev: React Performance Patterns',
        url: 'https://www.patterns.dev/react/',
        source: 'Patterns.dev',
      },
    ],
  },
  {
    tag: 'dom-events',
    label: 'DOM & Events',
    shortLabel: 'DOM & Events',
    description: 'Event bubbling/capturing, delegation, preventDefault, EventTarget, and MutationObserver.',
    keywords: [
      'addeventlistener',
      'stoppropagation',
      'preventdefault',
      'bubbling',
      'capturing',
      'delegation',
      'target',
      'currenttarget',
      'dom',
      'document.',
      'queryselector',
      'keydown',
      'eventemitter',
      'click outside',
    ],
    defaultResources: [
      {
        title: 'MDN: Introduction to events',
        url: 'https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Events',
        source: 'MDN',
      },
      {
        title: 'MDN: EventTarget.addEventListener()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener',
        source: 'MDN',
      },
    ],
  },
  {
    tag: 'css-layout-cascade',
    label: 'CSS Layout & Cascade',
    shortLabel: 'CSS & Cascade',
    description: 'Specificity, Flexbox, Grid, stacking contexts, BFC, containment, and box model.',
    keywords: [
      'css',
      'flexbox',
      'flex',
      'grid',
      'specificity',
      'z-index',
      'stacking context',
      'position:',
      'sticky',
      'absolute',
      'box-sizing',
      'margin collapse',
      'cascade',
      'media query',
    ],
    defaultResources: [
      {
        title: 'MDN: Cascade, specificity, and inheritance',
        url: 'https://developer.mozilla.org/en-US/docs/Learn/CSS/Building_blocks/Cascade_and_inheritance',
        source: 'MDN',
      },
      {
        title: 'Web.dev: Learn CSS Layout',
        url: 'https://web.dev/learn/css/layout/',
        source: 'Web.dev',
      },
    ],
  },
  {
    tag: 'web-accessibility',
    label: 'Web Accessibility (a11y)',
    shortLabel: 'Accessibility',
    description: 'Semantic HTML, WAI-ARIA roles/states, keyboard navigation, focus traps, and live regions.',
    keywords: [
      'aria-',
      'role=',
      'tabindex',
      'a11y',
      'accessibility',
      'screen reader',
      'focus',
      'keyboard',
      'wcag',
      'semantic',
      'tablist',
      'dialog',
      'aria-expanded',
      'aria-selected',
    ],
    defaultResources: [
      {
        title: 'MDN: WAI-ARIA basics',
        url: 'https://developer.mozilla.org/en-US/docs/Learn/Accessibility/WAI-ARIA_basics',
        source: 'MDN',
      },
      {
        title: 'Web.dev: Learn Accessibility',
        url: 'https://web.dev/learn/accessibility/',
        source: 'Web.dev',
      },
    ],
  },
];

export const TAXONOMY_MAP: Record<ConceptTag, TaxonomyEntry> = CONCEPT_TAXONOMY.reduce(
  (acc, entry) => {
    acc[entry.tag] = entry;
    return acc;
  },
  {} as Record<ConceptTag, TaxonomyEntry>
);

export const ALL_CONCEPT_TAGS: ConceptTag[] = CONCEPT_TAXONOMY.map((t) => t.tag);

export function createInitialTagStats(): Record<ConceptTag, TagTelemetry> {
  return CONCEPT_TAXONOMY.reduce((acc, entry) => {
    acc[entry.tag] = {
      tag: entry.tag,
      label: entry.label,
      masteryScore: 50,
      attemptsCount: 0,
      passedCount: 0,
      lastPracticedAt: null,
    };
    return acc;
  }, {} as Record<ConceptTag, TagTelemetry>);
}
