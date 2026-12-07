import type { CodingChallenge } from '@/types/schema';

export const CURATED_CHALLENGES: CodingChallenge[] = [
  {
    id: 'challenge-debounce',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement debounce(fn, wait)',
    difficulty: 'medium',
    tags: ['closures-scope', 'event-loop-async'],
    targetMinutes: 15,
    promptMarkdown:
      'Implement a `debounce(fn, wait)` utility that delays invoking `fn` until after `wait` milliseconds have elapsed since the last time the debounced function was called.',
    requirements: [
      'Delays execution of `fn` by `wait` milliseconds after the most recent invocation.',
      'Cancels any previously scheduled timer when called again within the wait window.',
      'Preserves `this` context and forwards all arguments passed to the debounced wrapper.',
      'Supports optional `cancel()` method on the returned function to clear pending execution.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function debounce(fn, wait = 0) {
  // TODO: implement trailing debounce preserving 'this' and args
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { debounce } from './index';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('debounce', () => {
  test('invokes fn only once after rapid consecutive calls', async () => {
    let calls = 0;
    let lastArg = null;
    const fn = debounce((val) => {
      calls += 1;
      lastArg = val;
    }, 30);

    fn('a');
    fn('b');
    fn('c');
    expect(calls).toBe(0);

    await sleep(55);
    expect(calls).toBe(1);
    expect(lastArg).toBe('c');
  });

  test('preserves this context and multiple arguments', async () => {
    const obj = {
      factor: 3,
      compute: debounce(function (a, b) {
        this.result = (a + b) * this.factor;
      }, 25),
    };

    obj.compute(2, 4);
    await sleep(50);
    expect(obj.result).toBe(18);
  });

  test('supports cancel() to abort pending invocation', async () => {
    let called = false;
    const fn = debounce(() => {
      called = true;
    }, 30);

    fn();
    if (typeof fn.cancel === 'function') {
      fn.cancel();
      await sleep(50);
      expect(called).toBe(false);
    } else {
      throw new Error('Expected debounced function to expose .cancel()');
    }
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function debounce(fn, wait = 0) {
  let timerId = null;

  function debounced(...args) {
    const context = this;
    if (timerId !== null) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      timerId = null;
      fn.apply(context, args);
    }, wait);
  }

  debounced.cancel = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  return debounced;
}
`,
    },
    explanationMarkdown:
      'Store `timerId` in a closure so each invocation clears any pending timeout via `clearTimeout` before scheduling a new `setTimeout`. Capture `const context = this` inside the non-arrow wrapper function so `fn.apply(context, args)` preserves dynamic method binding.',
    complexityNotes: 'Time: O(1) per call. Space: O(1) closure state (plus latest argument references while pending).',
    studyResources: [
      {
        title: 'MDN: Closures',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures',
        source: 'MDN',
      },
      {
        title: 'MDN: setTimeout()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-throttle',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement throttle(fn, wait)',
    difficulty: 'medium',
    tags: ['closures-scope', 'event-loop-async'],
    targetMinutes: 15,
    promptMarkdown:
      'Implement a leading-edge `throttle(fn, wait)` function that invokes `fn` at most once per `wait` milliseconds.',
    requirements: [
      'Executes `fn` immediately on the first call (leading edge).',
      'Ignores subsequent calls made before `wait` milliseconds have elapsed.',
      'Allows execution again once the cooldown period completes.',
      'Preserves `this` context and arguments.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function throttle(fn, wait = 0) {
  // TODO: implement leading-edge throttle
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { throttle } from './index';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('throttle', () => {
  test('invokes immediately and drops calls during cooldown', async () => {
    const calls = [];
    const fn = throttle((x) => calls.push(x), 40);

    fn(1);
    fn(2);
    fn(3);
    expect(calls).toEqual([1]);

    await sleep(60);
    fn(4);
    expect(calls).toEqual([1, 4]);
  });

  test('preserves this binding', () => {
    const ctx = {
      count: 0,
      inc: throttle(function (step) {
        this.count += step;
      }, 50),
    };
    ctx.inc(5);
    ctx.inc(10);
    expect(ctx.count).toBe(5);
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function throttle(fn, wait = 0) {
  let inCooldown = false;

  return function throttled(...args) {
    if (inCooldown) return;
    inCooldown = true;
    fn.apply(this, args);
    setTimeout(() => {
      inCooldown = false;
    }, wait);
  };
}
`,
    },
    explanationMarkdown:
      'Track a boolean cooldown flag in a closure. When `inCooldown` is `false`, execute `fn.apply(this, args)` immediately, set `inCooldown = true`, and schedule a timer to reset it after `wait` ms.',
    complexityNotes: 'Time: O(1) per invocation. Space: O(1).',
    studyResources: [
      {
        title: 'MDN: Function.prototype.apply()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/apply',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-promise-all',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement promiseAll(iterable)',
    difficulty: 'medium',
    tags: ['event-loop-async', 'js-builtins-polyfills'],
    targetMinutes: 20,
    promptMarkdown:
      'Build a polyfill `promiseAll(items)` matching `Promise.all` semantics without calling the native `Promise.all` method.',
    requirements: [
      'Resolves immediately with `[]` when passed an empty array.',
      'Preserves the exact input order of resolved values regardless of settlement timing.',
      'Handles non-promise primitive values seamlessly via `Promise.resolve`.',
      'Rejects immediately with the first rejection reason if any input promise rejects.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function promiseAll(iterable) {
  // TODO: implement Promise.all polyfill
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { promiseAll } from './index';

describe('promiseAll', () => {
  test('resolves empty iterable to []', async () => {
    const res = await promiseAll([]);
    expect(res).toEqual([]);
  });

  test('preserves input order even when slower promise starts first', async () => {
    const slow = new Promise((r) => setTimeout(() => r('first'), 35));
    const fast = new Promise((r) => setTimeout(() => r('second'), 5));
    const res = await promiseAll([slow, fast, 42]);
    expect(res).toEqual(['first', 'second', 42]);
  });

  test('rejects immediately on first rejection', async () => {
    const ok = new Promise((r) => setTimeout(() => r('ok'), 40));
    const fail = Promise.reject(new Error('boom'));
    let caught = null;
    try {
      await promiseAll([ok, fail]);
    } catch (err) {
      caught = err.message;
    }
    expect(caught).toBe('boom');
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function promiseAll(iterable) {
  const items = Array.from(iterable);
  if (items.length === 0) {
    return Promise.resolve([]);
  }

  return new Promise((resolve, reject) => {
    const results = new Array(items.length);
    let remaining = items.length;

    items.forEach((item, index) => {
      Promise.resolve(item).then(
        (value) => {
          results[index] = value;
          remaining -= 1;
          if (remaining === 0) {
            resolve(results);
          }
        },
        (reason) => {
          reject(reason);
        }
      );
    });
  });
}
`,
    },
    explanationMarkdown:
      'Convert the iterable to an array, handle the empty case immediately, and track a `remaining` counter. Store each resolved value at `results[index]` (never `.push()`) so completion timing never scrambles output order.',
    complexityNotes: 'Time: O(n) setup. Space: O(n) for the output array.',
    studyResources: [
      {
        title: 'MDN: Promise.all()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-deep-equal',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement deepEqual(a, b)',
    difficulty: 'medium',
    tags: ['js-builtins-polyfills', 'prototypes-this'],
    targetMinutes: 20,
    promptMarkdown:
      'Implement `deepEqual(a, b)` to perform structural deep equality across primitives, `NaN`, arrays, and nested plain objects.',
    requirements: [
      'Uses `Object.is` semantics for primitives (treating `NaN` equal to `NaN` and `+0 !== -0` or handling primitives accurately).',
      'Distinguishes arrays from plain objects (`deepEqual([], {}) === false`) and handles `null` safely.',
      'Recursively compares nested objects and arrays regardless of object key insertion order.',
      'Returns `false` when own enumerable key counts differ.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function deepEqual(a, b) {
  // TODO: implement recursive structural equality
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { deepEqual } from './index';

describe('deepEqual', () => {
  test('handles primitives, null, and NaN', () => {
    expect(deepEqual(1, 1)).toBe(true);
    expect(deepEqual(NaN, NaN)).toBe(true);
    expect(deepEqual(null, {})).toBe(false);
    expect(deepEqual('a', 'b')).toBe(false);
  });

  test('compares nested objects regardless of key order', () => {
    expect(
      deepEqual({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 })
    ).toBe(true);
    expect(deepEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false);
  });

  test('compares arrays and prevents array/object false positives', () => {
    expect(deepEqual([1, [2, 3]], [1, [2, 3]])).toBe(true);
    expect(deepEqual([1, 2], [2, 1])).toBe(false);
    expect(deepEqual([], {})).toBe(false);
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function deepEqual(a, b) {
  if (Object.is(a, b)) return true;

  if (
    a === null ||
    b === null ||
    typeof a !== 'object' ||
    typeof b !== 'object'
  ) {
    return false;
  }

  const isArrA = Array.isArray(a);
  const isArrB = Array.isArray(b);
  if (isArrA !== isArrB) return false;

  if (isArrA) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!deepEqual(a[key], b[key])) return false;
  }

  return true;
}
`,
    },
    explanationMarkdown:
      'Start with `Object.is(a, b)` to catch identical references, primitives, and `NaN === NaN`. Then guard against `null` and non-objects, ensure `Array.isArray(a) === Array.isArray(b)`, verify equal key lengths, and check `Object.prototype.hasOwnProperty.call(b, key)` before recursing.',
    complexityNotes: 'Time: O(N) over total nested keys/elements. Space: O(D) call stack where D is nesting depth.',
    studyResources: [
      {
        title: 'MDN: Object.is()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-event-emitter',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement EventEmitter class',
    difficulty: 'medium',
    tags: ['dom-events', 'closures-scope'],
    targetMinutes: 20,
    promptMarkdown:
      'Implement an `EventEmitter` class supporting `on(event, listener)`, `off(event, listener)`, `once(event, listener)`, and `emit(event, ...args)`.',
    requirements: [
      '`on` registers a listener and returns `this` for chaining.',
      '`emit` invokes all listeners for that event in registration order with `...args` and returns `true` if listeners existed, otherwise `false`.',
      '`off` removes a specific listener reference (including `once` wrappers if removed before firing).',
      '`once` invokes the listener at most one time, even if `emit` is called repeatedly.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export class EventEmitter {
  constructor() {
    // TODO: initialize listener registry
  }

  on(event, listener) {}

  off(event, listener) {}

  once(event, listener) {}

  emit(event, ...args) {}
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { EventEmitter } from './index';

describe('EventEmitter', () => {
  test('registers, emits with args, and unregisters listeners', () => {
    const emitter = new EventEmitter();
    const received = [];
    const handler = (a, b) => received.push(a + b);

    emitter.on('sum', handler);
    expect(emitter.emit('sum', 2, 3)).toBe(true);
    expect(emitter.emit('missing')).toBe(false);

    emitter.off('sum', handler);
    expect(emitter.emit('sum', 5, 5)).toBe(false);
    expect(received).toEqual([5]);
  });

  test('once fires at most one time and supports off before emit', () => {
    const emitter = new EventEmitter();
    let count = 0;
    const fn = () => {
      count += 1;
    };
    emitter.once('ping', fn);
    emitter.emit('ping');
    emitter.emit('ping');
    expect(count).toBe(1);

    let cancelled = false;
    const fn2 = () => {
      cancelled = true;
    };
    emitter.once('cancel', fn2);
    emitter.off('cancel', fn2);
    emitter.emit('cancel');
    expect(cancelled).toBe(false);
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export class EventEmitter {
  constructor() {
    this.events = new Map();
  }

  on(event, listener) {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event).push(listener);
    return this;
  }

  off(event, listener) {
    const list = this.events.get(event);
    if (!list) return this;
    const filtered = list.filter(
      (fn) => fn !== listener && fn.originalListener !== listener
    );
    if (filtered.length === 0) {
      this.events.delete(event);
    } else {
      this.events.set(event, filtered);
    }
    return this;
  }

  once(event, listener) {
    const wrapper = (...args) => {
      this.off(event, wrapper);
      listener.apply(this, args);
    };
    wrapper.originalListener = listener;
    return this.on(event, wrapper);
  }

  emit(event, ...args) {
    const list = this.events.get(event);
    if (!list || list.length === 0) return false;
    // Snapshot so once() unsubscriptions during emit don't skip subsequent listeners
    for (const fn of [...list]) {
      fn.apply(this, args);
    }
    return true;
  }
}
`,
    },
    explanationMarkdown:
      'Snapshotting `[...list]` inside `emit` prevents array mutation bugs when `once` removes itself during iteration. Attaching `wrapper.originalListener = listener` lets `off(event, listener)` clean up un-fired `once` listeners too.',
    complexityNotes: 'Time: O(1) for `on`, O(L) for `off`/`emit` where L is listener count for that event.',
    studyResources: [
      {
        title: 'MDN: EventTarget',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/EventTarget',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-curry',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement curry(fn)',
    difficulty: 'medium',
    tags: ['closures-scope', 'prototypes-this'],
    targetMinutes: 15,
    promptMarkdown:
      'Implement `curry(fn)` so a function of arity `fn.length` can be called with one or multiple arguments at a time until enough arguments are collected.',
    requirements: [
      'Supports single-arg `curried(1)(2)(3)` and multi-arg `curried(1, 2)(3)` calls.',
      'Supports calling with zero arguments `curried()()(1, 2, 3)` without crashing.',
      'Preserves `this` context when invoked as a method.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function curry(fn) {
  // TODO: implement arity-based curry
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { curry } from './index';

describe('curry', () => {
  test('supports single and multi-argument partial calls', () => {
    const add3 = (a, b, c) => a + b + c;
    const curried = curry(add3);
    expect(curried(1)(2)(3)).toBe(6);
    expect(curried(1, 2)(3)).toBe(6);
    expect(curried(1)(2, 3)).toBe(6);
    expect(curried()(1, 2)()(3)).toBe(6);
  });

  test('preserves this context', () => {
    const obj = {
      base: 10,
      add: curry(function (a, b) {
        return this.base + a + b;
      }),
    };
    expect(obj.add(2)(3)).toBe(15);
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) {
      return fn.apply(this, args);
    }
    return (...nextArgs) => curried.apply(this, [...args, ...nextArgs]);
  };
}
`,
    },
    explanationMarkdown:
      'When accumulated `args.length >= fn.length`, invoke `fn.apply(this, args)`. Otherwise return an arrow function that captures lexical `this` and forwards combined `[...args, ...nextArgs]` back into `curried.apply(this, ...)`.',
    complexityNotes: 'Time: O(A) across partial calls where A is `fn.length`. Space: O(A).',
    studyResources: [
      {
        title: 'MDN: Function.length',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/length',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-flatten',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement flatten(array, depth)',
    difficulty: 'easy',
    tags: ['js-builtins-polyfills'],
    targetMinutes: 12,
    promptMarkdown:
      'Implement `flatten(arr, depth = 1)` without using `Array.prototype.flat`, supporting both finite depths and `Infinity`.',
    requirements: [
      'Defaults `depth` to `1`.',
      'Flattens nested arrays up to `depth` levels deep.',
      'Does not mutate the input array and preserves non-array elements (including `null` and objects).',
      'Handles `depth = Infinity` for arbitrary nesting.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function flatten(arr, depth = 1) {
  // TODO: implement recursive or stack-based flatten
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { flatten } from './index';

describe('flatten', () => {
  test('flattens one level by default', () => {
    expect(flatten([1, [2, [3, 4]]])).toEqual([1, 2, [3, 4]]);
  });

  test('respects depth = 0 and depth = Infinity', () => {
    const input = [1, [2, [3, [4]]]];
    expect(flatten(input, 0)).toEqual([1, [2, [3, [4]]]]);
    expect(flatten(input, Infinity)).toEqual([1, 2, 3, 4]);
  });

  test('preserves non-array values without mutating input', () => {
    const input = [null, [{ a: 1 }], undefined];
    expect(flatten(input)).toEqual([null, { a: 1 }, undefined]);
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function flatten(arr, depth = 1) {
  if (depth <= 0) return arr.slice();
  const result = [];
  for (const item of arr) {
    if (Array.isArray(item)) {
      result.push(...flatten(item, depth - 1));
    } else {
      result.push(item);
    }
  }
  return result;
}
`,
    },
    explanationMarkdown:
      'Recurse only when `Array.isArray(item)` and `depth > 0`, decrementing `depth - 1` (`Infinity - 1` remains `Infinity`). Returning `arr.slice()` when `depth <= 0` prevents mutating the caller array.',
    complexityNotes: 'Time: O(N) total elements visited. Space: O(N + D) for output and recursion stack.',
    studyResources: [
      {
        title: 'MDN: Array.prototype.flat()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/flat',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-memoize',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement memoize(fn, resolver)',
    difficulty: 'medium',
    tags: ['closures-scope', 'js-builtins-polyfills'],
    targetMinutes: 15,
    promptMarkdown:
      'Create a `memoize(fn, resolver)` higher-order function that caches results in a `Map` and supports an optional custom cache-key `resolver(...args)`.',
    requirements: [
      'Caches return values (including `undefined`, `null`, `0`, and `false`) without re-invoking `fn`.',
      'Uses `resolver(...args)` if provided, otherwise defaults to a safe multi-argument key.',
      'Preserves `this` context when invoking `fn`.',
      'Exposes `.cache` (`Map`) on the memoized function.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function memoize(fn, resolver) {
  // TODO: implement memoize with .cache Map
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { memoize } from './index';

describe('memoize', () => {
  test('caches falsy return values and avoids duplicate calls', () => {
    let calls = 0;
    const fn = memoize((x) => {
      calls += 1;
      return x === 0 ? 0 : undefined;
    });

    expect(fn(0)).toBe(0);
    expect(fn(0)).toBe(0);
    expect(fn(1)).toBeUndefined();
    expect(fn(1)).toBeUndefined();
    expect(calls).toBe(2);
  });

  test('supports custom resolver and multi-arg default keys', () => {
    let calls = 0;
    const add = memoize((a, b) => {
      calls += 1;
      return a + b;
    });
    expect(add(1, 2)).toBe(3);
    expect(add(1, 2)).toBe(3);
    expect(add(2, 1)).toBe(3);
    expect(calls).toBe(2);

    let customCalls = 0;
    const byId = memoize(
      (user) => {
        customCalls += 1;
        return user.name.toUpperCase();
      },
      (user) => user.id
    );
    expect(byId({ id: 7, name: 'ada' })).toBe('ADA');
    expect(byId({ id: 7, name: 'different' })).toBe('ADA');
    expect(customCalls).toBe(1);
    expect(byId.cache instanceof Map).toBe(true);
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function memoize(fn, resolver) {
  const cache = new Map();

  function memoized(...args) {
    const key = resolver ? resolver.apply(this, args) : JSON.stringify(args);
    if (cache.has(key)) {
      return cache.get(key);
    }
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  }

  memoized.cache = cache;
  return memoized;
}
`,
    },
    explanationMarkdown:
      'Always check `cache.has(key)` rather than truthiness of `cache.get(key)` so cached falsy values (`0`, `false`, `undefined`, `null`) still produce cache hits.',
    complexityNotes: 'Time: O(1) amortized cache lookup (plus key serialization). Space: O(K) unique keys.',
    studyResources: [
      {
        title: 'MDN: Map',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-classnames',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement classNames(...args)',
    difficulty: 'easy',
    tags: ['js-builtins-polyfills', 'css-layout-cascade'],
    targetMinutes: 12,
    promptMarkdown:
      'Implement a `classNames(...args)` utility (like the popular `clsx`/`classnames` package) that conditionally joins CSS class strings.',
    requirements: [
      'Includes truthy string and non-zero number arguments.',
      'Ignores `false`, `null`, `undefined`, `0`, and empty strings.',
      'Flattens arbitrarily nested arrays recursively.',
      'Includes object keys whose values are truthy.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function classNames(...args) {
  // TODO: implement classNames utility
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { classNames } from './index';

describe('classNames', () => {
  test('joins strings, numbers, and ignores falsy values', () => {
    expect(classNames('btn', null, false, undefined, 0, '', 'primary', 2)).toBe(
      'btn primary 2'
    );
  });

  test('handles nested arrays and objects', () => {
    expect(
      classNames(
        'card',
        ['elevated', ['rounded', false]],
        { active: true, disabled: false, highlighted: 1 }
      )
    ).toBe('card elevated rounded active highlighted');
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function classNames(...args) {
  const classes = [];

  for (const arg of args) {
    if (!arg) continue;
    const type = typeof arg;
    if (type === 'string' || type === 'number') {
      classes.push(String(arg));
    } else if (Array.isArray(arg)) {
      const inner = classNames(...arg);
      if (inner) classes.push(inner);
    } else if (type === 'object') {
      for (const [key, value] of Object.entries(arg)) {
        if (value) classes.push(key);
      }
    }
  }

  return classes.join(' ');
}
`,
    },
    explanationMarkdown:
      'Skipping falsy primitives early (`if (!arg) continue;`) handles `false`, `null`, `undefined`, `0`, and `""` in one guard. Recursing on arrays and iterating `Object.entries` on objects produces a clean space-joined string.',
    complexityNotes: 'Time: O(N) total arguments/keys. Space: O(N).',
    studyResources: [
      {
        title: 'MDN: Object.entries()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-deep-clone',
    type: 'coding',
    subtype: 'js-utility',
    title: 'Implement deepClone(value) with Circular Refs',
    difficulty: 'hard',
    tags: ['js-builtins-polyfills', 'prototypes-this'],
    targetMinutes: 20,
    promptMarkdown:
      'Implement `deepClone(value)` to recursively clone objects, arrays, `Date`, and `RegExp` instances while safely handling circular references.',
    requirements: [
      'Returns primitives and functions as-is.',
      'Clones `Date` and `RegExp` instances into independent copies.',
      'Creates independent deep copies of nested arrays and plain objects.',
      'Tracks visited objects with a `WeakMap` so circular references do not cause stack overflow.',
    ],
    template: 'vanilla',
    starterFiles: {
      '/index.js': `export function deepClone(value, seen = new WeakMap()) {
  // TODO: implement deepClone handling Date, RegExp, Arrays, Objects & circular refs
}
`,
    },
    testFile: {
      path: '/index.test.js',
      hidden: false,
      code: `import { deepClone } from './index';

describe('deepClone', () => {
  test('clones nested objects, arrays, Date, and RegExp independently', () => {
    const original = {
      d: new Date('2025-01-01T00:00:00Z'),
      r: /abc/gi,
      arr: [{ n: 1 }],
    };
    const cloned = deepClone(original);
    expect(cloned).not.toBe(original);
    expect(cloned.d).not.toBe(original.d);
    expect(cloned.d.getTime()).toBe(original.d.getTime());
    expect(cloned.r).not.toBe(original.r);
    expect(cloned.r.source).toBe('abc');
    expect(cloned.r.flags).toBe('gi');

    cloned.arr[0].n = 99;
    expect(original.arr[0].n).toBe(1);
  });

  test('handles circular references safely', () => {
    const node = { name: 'root' };
    node.self = node;
    const copy = deepClone(node);
    expect(copy).not.toBe(node);
    expect(copy.self).toBe(copy);
  });
});
`,
    },
    solutionFiles: {
      '/index.js': `export function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (value instanceof Date) {
    return new Date(value.getTime());
  }

  if (value instanceof RegExp) {
    return new RegExp(value.source, value.flags);
  }

  if (seen.has(value)) {
    return seen.get(value);
  }

  const clone = Array.isArray(value) ? [] : {};
  seen.set(value, clone);

  for (const key of Reflect.ownKeys(value)) {
    const desc = Object.getOwnPropertyDescriptor(value, key);
    if (desc && desc.enumerable) {
      clone[key] = deepClone(value[key], seen);
    }
  }

  return clone;
}
`,
    },
    explanationMarkdown:
      'Registering `seen.set(value, clone)` **before** recursing into child properties is the critical trick: if a descendant references an ancestor, `seen.has(value)` returns the partially constructed `clone` instead of recursing infinitely.',
    complexityNotes: 'Time: O(N) nodes/edges. Space: O(N) for WeakMap and cloned graph.',
    studyResources: [
      {
        title: 'MDN: WeakMap',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakMap',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-javascript-interview-questions',
  },
  {
    id: 'challenge-ui-tabs',
    type: 'coding',
    subtype: 'ui-component',
    title: 'Build Accessible Tabs Component',
    difficulty: 'medium',
    tags: ['web-accessibility', 'react-hooks-state', 'dom-events'],
    targetMinutes: 25,
    promptMarkdown:
      'Build an accessible React `Tabs` component rendered by `App` following the WAI-ARIA Authoring Practices Guide.',
    requirements: [
      'Renders a `role="tablist"` container with `role="tab"` buttons and `role="tabpanel"` content.',
      'Links each tab and panel via matching `aria-controls` / `id` and `aria-labelledby`, and sets `aria-selected` accurately.',
      'Implements roving `tabIndex` (`0` on active tab, `-1` on inactive tabs) and ArrowLeft/ArrowRight keyboard switching.',
      'Clicking a tab displays only that tab panel.',
    ],
    template: 'react',
    starterFiles: {
      '/App.js': `import React, { useState } from 'react';
import './styles.css';

const DEFAULT_ITEMS = [
  { id: 'overview', label: 'Overview', content: 'Overview panel content' },
  { id: 'api', label: 'API', content: 'API reference panel content' },
  { id: 'examples', label: 'Examples', content: 'Interactive examples panel content' },
];

export function Tabs({ items = DEFAULT_ITEMS }) {
  const [activeIndex, setActiveIndex] = useState(0);

  // TODO: implement accessible tablist, aria-selected, roving tabIndex, ArrowLeft/ArrowRight
  return (
    <div className="tabs-container">
      <div>{items[activeIndex]?.content}</div>
    </div>
  );
}

export default function App() {
  return (
    <main className="page">
      <Tabs items={DEFAULT_ITEMS} />
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.tabs-list {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #27272a;
  margin-bottom: 16px;
}
.tab-btn {
  padding: 8px 14px;
  background: transparent;
  color: #a1a1aa;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}
.tab-btn[aria-selected="true"] {
  color: #fafafa;
  border-bottom-color: #6366f1;
}
.tab-panel {
  padding: 12px;
  background: #111114;
  border: 1px solid #27272a;
  border-radius: 6px;
}
`,
    },
    testFile: {
      path: '/App.test.js',
      hidden: false,
      code: `import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

describe('Accessible Tabs', () => {
  test('renders tablist, tabs, and switches panel on click', () => {
    render(<App />);
    const tablist = screen.getByRole('tablist');
    expect(tablist).toBeTruthy();

    const tabs = screen.getAllByRole('tab');
    expect(tabs.length).toBe(3);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs[1].getAttribute('aria-selected')).toBe('false');
    expect(tabs[0].getAttribute('tabindex')).toBe('0');
    expect(tabs[1].getAttribute('tabindex')).toBe('-1');

    fireEvent.click(tabs[1]);
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    const panel = screen.getByRole('tabpanel');
    expect(panel.textContent).toContain('API reference panel content');
  });

  test('navigates between tabs using ArrowRight and ArrowLeft', () => {
    render(<App />);
    const tabs = screen.getAllByRole('tab');
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tabs[1], { key: 'ArrowLeft' });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
  });
});
`,
    },
    solutionFiles: {
      '/App.js': `import React, { useRef, useState } from 'react';
import './styles.css';

const DEFAULT_ITEMS = [
  { id: 'overview', label: 'Overview', content: 'Overview panel content' },
  { id: 'api', label: 'API', content: 'API reference panel content' },
  { id: 'examples', label: 'Examples', content: 'Interactive examples panel content' },
];

export function Tabs({ items = DEFAULT_ITEMS }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef([]);

  function selectIndex(nextIndex) {
    const wrapped = (nextIndex + items.length) % items.length;
    setActiveIndex(wrapped);
    tabRefs.current[wrapped]?.focus();
  }

  function handleKeyDown(e, index) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectIndex(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectIndex(index - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      selectIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      selectIndex(items.length - 1);
    }
  }

  const activeItem = items[activeIndex];

  return (
    <div className="tabs-container">
      <div className="tabs-list" role="tablist" aria-label="Documentation sections">
        {items.map((item, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={\`tab-\${item.id}\`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={\`panel-\${item.id}\`}
              tabIndex={isSelected ? 0 : -1}
              className="tab-btn"
              onClick={() => setActiveIndex(idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {activeItem && (
        <div
          id={\`panel-\${activeItem.id}\`}
          role="tabpanel"
          aria-labelledby={\`tab-\${activeItem.id}\`}
          tabIndex={0}
          className="tab-panel"
        >
          {activeItem.content}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <main className="page">
      <Tabs items={DEFAULT_ITEMS} />
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.tabs-list {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #27272a;
  margin-bottom: 16px;
}
.tab-btn {
  padding: 8px 14px;
  background: transparent;
  color: #a1a1aa;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}
.tab-btn[aria-selected="true"] {
  color: #fafafa;
  border-bottom-color: #6366f1;
}
.tab-panel {
  padding: 12px;
  background: #111114;
  border: 1px solid #27272a;
  border-radius: 6px;
}
`,
    },
    explanationMarkdown:
      'Following WAI-ARIA Tabs Pattern, only the active tab gets `tabIndex={0}` while inactive tabs receive `tabIndex={-1}` (roving tabindex). `ArrowRight` / `ArrowLeft` wrap cleanly using `(index + length) % length` and move DOM focus via refs.',
    complexityNotes: 'Focus management uses O(1) ref indexing and avoids unnecessary hidden panel re-renders.',
    studyResources: [
      {
        title: 'MDN: ARIA tab role',
        url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/tab_role',
        source: 'MDN',
      },
    ],
    sourceRepo: 'sadanandpai/frontend-mini-challenges',
  },
  {
    id: 'challenge-ui-accordion',
    type: 'coding',
    subtype: 'ui-component',
    title: 'Build Accessible Accordion Component',
    difficulty: 'easy',
    tags: ['web-accessibility', 'react-hooks-state', 'css-layout-cascade'],
    targetMinutes: 20,
    promptMarkdown:
      'Build an accessible `Accordion` component rendered by `App` supporting single-open mode by default and an optional `allowMultiple` prop.',
    requirements: [
      'Each trigger is a `<button>` with `aria-expanded` (`"true"` / `"false"`) and `aria-controls` pointing to its region id.',
      'Clicking an item toggles its panel open/closed.',
      'When `allowMultiple` is false (default), opening a second item closes the first.',
    ],
    template: 'react',
    starterFiles: {
      '/App.js': `import React, { useState } from 'react';
import './styles.css';

const SECTIONS = [
  { id: 's1', title: 'What is a closure?', body: 'A closure bundles a function with its lexical environment.' },
  { id: 's2', title: 'What is the event loop?', body: 'It coordinates call stack execution with task and microtask queues.' },
  { id: 's3', title: 'What is ARIA?', body: 'Accessible Rich Internet Applications attributes add semantics for assistive tech.' },
];

export function Accordion({ sections = SECTIONS, allowMultiple = false }) {
  // TODO: manage openIds state and render accessible trigger buttons + panels
  return <div className="accordion" />;
}

export default function App() {
  return (
    <main className="page">
      <Accordion sections={SECTIONS} />
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.accordion {
  border: 1px solid #27272a;
  border-radius: 8px;
  overflow: hidden;
}
.accordion-item + .accordion-item {
  border-top: 1px solid #27272a;
}
.accordion-trigger {
  width: 100%;
  text-align: left;
  padding: 12px 16px;
  background: #111114;
  color: #fafafa;
  border: none;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
}
.accordion-panel {
  padding: 12px 16px;
  background: #18181b;
  color: #a1a1aa;
}
`,
    },
    testFile: {
      path: '/App.test.js',
      hidden: false,
      code: `import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import App, { Accordion } from './App';

describe('Accordion', () => {
  test('toggles sections and closes previous in single mode', () => {
    render(<App />);
    const btn1 = screen.getByRole('button', { name: /closure/i });
    const btn2 = screen.getByRole('button', { name: /event loop/i });

    expect(btn1.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(btn1);
    expect(btn1.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/lexical environment/i)).toBeTruthy();

    fireEvent.click(btn2);
    expect(btn1.getAttribute('aria-expanded')).toBe('false');
    expect(btn2.getAttribute('aria-expanded')).toBe('true');
  });

  test('supports allowMultiple mode', () => {
    render(
      <Accordion
        allowMultiple
        sections={[
          { id: 'a', title: 'First', body: 'First body' },
          { id: 'b', title: 'Second', body: 'Second body' },
        ]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /First/i }));
    fireEvent.click(screen.getByRole('button', { name: /Second/i }));
    expect(screen.getByText('First body')).toBeTruthy();
    expect(screen.getByText('Second body')).toBeTruthy();
  });
});
`,
    },
    solutionFiles: {
      '/App.js': `import React, { useState } from 'react';
import './styles.css';

const SECTIONS = [
  { id: 's1', title: 'What is a closure?', body: 'A closure bundles a function with its lexical environment.' },
  { id: 's2', title: 'What is the event loop?', body: 'It coordinates call stack execution with task and microtask queues.' },
  { id: 's3', title: 'What is ARIA?', body: 'Accessible Rich Internet Applications attributes add semantics for assistive tech.' },
];

export function Accordion({ sections = SECTIONS, allowMultiple = false }) {
  const [openIds, setOpenIds] = useState([]);

  function toggle(id) {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (allowMultiple) {
        return isOpen ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return isOpen ? [] : [id];
    });
  }

  return (
    <div className="accordion">
      {sections.map((section) => {
        const isOpen = openIds.includes(section.id);
        const panelId = \`acc-panel-\${section.id}\`;
        const btnId = \`acc-btn-\${section.id}\`;
        return (
          <div key={section.id} className="accordion-item">
            <button
              id={btnId}
              type="button"
              className="accordion-trigger"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggle(section.id)}
            >
              <span>{section.title}</span>
              <span aria-hidden="true">{isOpen ? '-' : '+'}</span>
            </button>
            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={btnId}
                className="accordion-panel"
              >
                {section.body}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function App() {
  return (
    <main className="page">
      <Accordion sections={SECTIONS} />
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.accordion {
  border: 1px solid #27272a;
  border-radius: 8px;
  overflow: hidden;
}
.accordion-item + .accordion-item {
  border-top: 1px solid #27272a;
}
.accordion-trigger {
  width: 100%;
  text-align: left;
  padding: 12px 16px;
  background: #111114;
  color: #fafafa;
  border: none;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
}
.accordion-panel {
  padding: 12px 16px;
  background: #18181b;
  color: #a1a1aa;
}
`,
    },
    explanationMarkdown:
      'Storing an array of `openIds` unifies single-select (`isOpen ? [] : [id]`) and `allowMultiple` (`prev.filter` vs `[...prev, id]`) without duplicated state variables.',
    complexityNotes: 'O(N) sections rendered; semantic `<button>` handles Space/Enter natively.',
    studyResources: [
      {
        title: 'MDN: aria-expanded',
        url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-expanded',
        source: 'MDN',
      },
    ],
    sourceRepo: 'sadanandpai/frontend-mini-challenges',
  },
  {
    id: 'challenge-ui-modal',
    type: 'coding',
    subtype: 'ui-component',
    title: 'Build Accessible Modal Dialog',
    difficulty: 'medium',
    tags: ['web-accessibility', 'dom-events', 'react-hooks-state'],
    targetMinutes: 25,
    promptMarkdown:
      'Build an accessible `Modal` dialog triggered from `App` with backdrop click dismissal, `Escape` key dismissal, and proper ARIA dialog attributes.',
    requirements: [
      'Renders with `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` linked to the modal heading.',
      'Pressing `Escape` closes an open modal.',
      'Clicking the backdrop closes the modal, while clicking inside the dialog surface does NOT close it.',
      'Includes an accessible Close button.',
    ],
    template: 'react',
    starterFiles: {
      '/App.js': `import React, { useEffect, useState } from 'react';
import './styles.css';

export function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;
  // TODO: implement Escape listener, backdrop click close, role="dialog", aria-modal="true"
  return <div>{children}</div>;
}

export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <main className="page">
      <button type="button" onClick={() => setOpen(true)}>
        Open Modal
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Confirm Action">
        <p>Are you sure you want to proceed?</p>
      </Modal>
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: grid;
  place-items: center;
}
.modal-dialog {
  width: 360px;
  background: #111114;
  border: 1px solid #27272a;
  border-radius: 8px;
  padding: 16px;
}
`,
    },
    testFile: {
      path: '/App.test.js',
      hidden: false,
      code: `import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

describe('Accessible Modal', () => {
  test('opens with dialog semantics and closes on Close button', () => {
    render(<App />);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /open modal/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('closes on Escape and backdrop click, but not inner click', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /open modal/i }));

    const dialog = screen.getByRole('dialog');
    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /open modal/i }));
    const backdrop = screen.getByTestId('modal-backdrop');
    fireEvent.click(backdrop);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
`,
    },
    solutionFiles: {
      '/App.js': `import React, { useEffect, useState } from 'react';
import './styles.css';

export function Modal({ isOpen, onClose, title, children }) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      data-testid="modal-backdrop"
      onClick={onClose}
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-heading"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="modal-heading">{title}</h2>
          <button type="button" aria-label="Close modal" onClick={onClose}>
            Close
          </button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}

export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <main className="page">
      <button type="button" onClick={() => setOpen(true)}>
        Open Modal
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Confirm Action">
        <p>Are you sure you want to proceed?</p>
      </Modal>
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: grid;
  place-items: center;
}
.modal-dialog {
  width: 360px;
  background: #111114;
  border: 1px solid #27272a;
  border-radius: 8px;
  padding: 16px;
}
`,
    },
    explanationMarkdown:
      'Calling `e.stopPropagation()` on the dialog container stops clicks inside the dialog from bubbling up to the backdrop overlay, while the `useEffect` cleanup removes the `document` Escape listener whenever the modal closes or unmounts.',
    complexityNotes: 'Clean event listener lifecycle prevents memory leaks across repeated open/close cycles.',
    studyResources: [
      {
        title: 'MDN: ARIA dialog role',
        url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/dialog_role',
        source: 'MDN',
      },
    ],
    sourceRepo: 'greatfrontend/top-reactjs-interview-questions',
  },
  {
    id: 'challenge-ui-autocomplete',
    type: 'coding',
    subtype: 'ui-component',
    title: 'Build Accessible Autocomplete Combobox',
    difficulty: 'hard',
    tags: ['react-hooks-state', 'dom-events', 'web-accessibility'],
    targetMinutes: 30,
    promptMarkdown:
      'Build an accessible `Autocomplete` combobox that filters options case-insensitively as the user types and supports keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`).',
    requirements: [
      'Input carries `role="combobox"` and `aria-expanded` reflecting dropdown visibility.',
      'Suggestions render inside `role="listbox"` with `role="option"` items.',
      'Pressing `ArrowDown`/`ArrowUp` updates the highlighted option (`aria-selected`), and `Enter` selects it into the input.',
      'Pressing `Escape` closes the dropdown.',
    ],
    template: 'react',
    starterFiles: {
      '/App.js': `import React, { useState } from 'react';
import './styles.css';

const FRAMEWORKS = ['React', 'Next.js', 'Remix', 'SvelteKit', 'SolidStart', 'Astro'];

export function Autocomplete({ options = FRAMEWORKS }) {
  const [query, setQuery] = useState('');
  // TODO: implement filtering, listbox/option roles, and keyboard navigation
  return (
    <div className="autocomplete">
      <input
        role="combobox"
        aria-expanded={false}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search frameworks..."
      />
    </div>
  );
}

export default function App() {
  return (
    <main className="page">
      <Autocomplete options={FRAMEWORKS} />
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.autocomplete {
  width: 280px;
  position: relative;
}
.autocomplete input {
  width: 100%;
  padding: 8px 12px;
  background: #111114;
  color: #fafafa;
  border: 1px solid #27272a;
  border-radius: 6px;
}
.listbox {
  margin-top: 4px;
  padding: 4px;
  list-style: none;
  background: #111114;
  border: 1px solid #27272a;
  border-radius: 6px;
}
.option {
  padding: 6px 10px;
  cursor: pointer;
  border-radius: 4px;
}
.option[aria-selected="true"] {
  background: #6366f1;
  color: #ffffff;
}
`,
    },
    testFile: {
      path: '/App.test.js',
      hidden: false,
      code: `import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

describe('Autocomplete Combobox', () => {
  test('filters options and selects via keyboard', () => {
    render(<App />);
    const input = screen.getByRole('combobox');

    fireEvent.change(input, { target: { value: 're' } });
    expect(input.getAttribute('aria-expanded')).toBe('true');

    const options = screen.getAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(['React', 'Remix']);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(options[1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('Remix');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  test('closes dropdown on Escape', () => {
    render(<App />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'a' } });
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
`,
    },
    solutionFiles: {
      '/App.js': `import React, { useState } from 'react';
import './styles.css';

const FRAMEWORKS = ['React', 'Next.js', 'Remix', 'SvelteKit', 'SolidStart', 'Astro'];

export function Autocomplete({ options = FRAMEWORKS }) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const filtered = options.filter((opt) =>
    opt.toLowerCase().includes(query.trim().toLowerCase())
  );

  const showList = isOpen && filtered.length > 0;

  function selectOption(value) {
    setQuery(value);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev <= 0 ? filtered.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && showList && activeIndex >= 0) {
      e.preventDefault();
      selectOption(filtered[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div className="autocomplete">
      <input
        role="combobox"
        aria-expanded={showList}
        aria-autocomplete="list"
        aria-controls="ac-listbox"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder="Search frameworks..."
      />
      {showList && (
        <ul id="ac-listbox" role="listbox" className="listbox">
          {filtered.map((opt, idx) => (
            <li
              key={opt}
              role="option"
              aria-selected={idx === activeIndex}
              className="option"
              onMouseDown={(e) => {
                e.preventDefault();
                selectOption(opt);
              }}
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function App() {
  return (
    <main className="page">
      <Autocomplete options={FRAMEWORKS} />
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.autocomplete {
  width: 280px;
  position: relative;
}
.autocomplete input {
  width: 100%;
  padding: 8px 12px;
  background: #111114;
  color: #fafafa;
  border: 1px solid #27272a;
  border-radius: 6px;
}
.listbox {
  margin-top: 4px;
  padding: 4px;
  list-style: none;
  background: #111114;
  border: 1px solid #27272a;
  border-radius: 6px;
}
.option {
  padding: 6px 10px;
  cursor: pointer;
  border-radius: 4px;
}
.option[aria-selected="true"] {
  background: #6366f1;
  color: #ffffff;
}
`,
    },
    explanationMarkdown:
      'Keep keyboard focus on the `<input role="combobox">` while tracking `activeIndex` in state for `aria-selected` highlighting. Using `onMouseDown` with `preventDefault()` on options avoids input blur racing with click selection.',
    complexityNotes: 'O(N) case-insensitive substring filter per keystroke; reset `activeIndex` whenever `query` changes.',
    studyResources: [
      {
        title: 'MDN: ARIA combobox role',
        url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/combobox_role',
        source: 'MDN',
      },
    ],
    sourceRepo: 'sadanandpai/frontend-mini-challenges',
  },
  {
    id: 'challenge-ui-star-rating',
    type: 'coding',
    subtype: 'ui-component',
    title: 'Build Accessible Star Rating Widget',
    difficulty: 'easy',
    tags: ['react-hooks-state', 'web-accessibility', 'css-layout-cascade'],
    targetMinutes: 15,
    promptMarkdown:
      'Build an interactive 5-star `StarRating` component with hover preview, click selection, and radio-group accessibility semantics.',
    requirements: [
      'Container uses `role="radiogroup"` and each star button uses `role="radio"` with `aria-checked` and descriptive `aria-label` (e.g., `"3 stars"`).',
      'Clicking a star locks in the selected rating.',
      'Hovering previews stars up to the hovered index and resets to the selected rating on mouse leave.',
    ],
    template: 'react',
    starterFiles: {
      '/App.js': `import React, { useState } from 'react';
import './styles.css';

export function StarRating({ max = 5, initialRating = 0 }) {
  const [rating, setRating] = useState(initialRating);
  // TODO: implement hover preview, click selection, role="radiogroup", role="radio"
  return <div />;
}

export default function App() {
  return (
    <main className="page">
      <StarRating max={5} initialRating={2} />
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.star-group {
  display: inline-flex;
  gap: 6px;
}
.star-btn {
  background: transparent;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #3f3f46;
}
.star-btn.filled {
  color: #f59e0b;
}
`,
    },
    testFile: {
      path: '/App.test.js',
      hidden: false,
      code: `import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

describe('StarRating', () => {
  test('renders radiogroup with 5 stars and updates aria-checked on click', () => {
    render(<App />);
    expect(screen.getByRole('radiogroup')).toBeTruthy();
    const stars = screen.getAllByRole('radio');
    expect(stars.length).toBe(5);
    expect(stars[1].getAttribute('aria-checked')).toBe('true');

    fireEvent.click(stars[3]);
    expect(stars[3].getAttribute('aria-checked')).toBe('true');
    expect(stars[1].getAttribute('aria-checked')).toBe('false');
  });

  test('shows hover preview and reverts on mouseLeave', () => {
    render(<App />);
    const group = screen.getByRole('radiogroup');
    const stars = screen.getAllByRole('radio');

    fireEvent.mouseEnter(stars[4]);
    expect(stars[4].className).toContain('filled');

    fireEvent.mouseLeave(group);
    expect(stars[4].className).not.toContain('filled');
    expect(stars[1].className).toContain('filled');
  });
});
`,
    },
    solutionFiles: {
      '/App.js': `import React, { useState } from 'react';
import './styles.css';

export function StarRating({ max = 5, initialRating = 0 }) {
  const [rating, setRating] = useState(initialRating);
  const [hovered, setHovered] = useState(0);

  const displayRating = hovered || rating;

  return (
    <div
      className="star-group"
      role="radiogroup"
      aria-label="Star rating"
      onMouseLeave={() => setHovered(0)}
    >
      {Array.from({ length: max }, (_, idx) => {
        const value = idx + 1;
        const isFilled = value <= displayRating;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={\`\${value} \${value === 1 ? 'star' : 'stars'}\`}
            className={\`star-btn\${isFilled ? ' filled' : ''}\`}
            onClick={() => setRating(value)}
            onMouseEnter={() => setHovered(value)}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}

export default function App() {
  return (
    <main className="page">
      <StarRating max={5} initialRating={2} />
    </main>
  );
}
`,
      '/styles.css': `.page {
  font-family: system-ui, sans-serif;
  padding: 20px;
  background: #09090b;
  color: #fafafa;
  min-height: 100vh;
}
.star-group {
  display: inline-flex;
  gap: 6px;
}
.star-btn {
  background: transparent;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #3f3f46;
}
.star-btn.filled {
  color: #f59e0b;
}
`,
    },
    explanationMarkdown:
      'Deriving `displayRating = hovered || rating` separates visual preview state (`hovered`) from committed selection (`rating`), while `onMouseLeave` on the parent `radiogroup` avoids flicker when moving the cursor across gaps between star buttons.',
    complexityNotes: 'Time: O(max) render. Space: O(1) state.',
    studyResources: [
      {
        title: 'MDN: ARIA radio role',
        url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/radio_role',
        source: 'MDN',
      },
    ],
    sourceRepo: 'sadanandpai/frontend-mini-challenges',
  },
];
