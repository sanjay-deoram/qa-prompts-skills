# Example: a limit, an error and a timer in TypeScript

Checked on Vitest 5.1.2 and 4.1.12.

## A limit

The requirement: only whole numbers from 1 to 100 are allowed. The code and its test are in `examples/draft-editor` in this kit's repository.

```text
/qa-unit Test isValidQuantity. Only whole numbers from 1 to 100 are allowed.
Run the tests and show me the results.
```

`quantity.mjs` is the code under test:

```js
const highest = process.env.BUG === 'wrong-limit' ? 99 : 100;

/** A quantity is a whole number from 1 to 100. */
export function isValidQuantity(value) {
  return Number.isInteger(value) && value >= 1 && value <= highest;
}
```

The first line belongs to the practice application. It switches on a fault, so that you can see the test fail.

`quantity.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { isValidQuantity } from './quantity.mjs';

describe('isValidQuantity', () => {
  it.each([
    { value: 0, valid: false },
    { value: 1, valid: true },
    { value: 100, valid: true },
    { value: 101, valid: false },
    { value: 2.5, valid: false },
  ])('DRAFT_RULE_01 answers $valid to a quantity of $value', ({ value, valid }) => {
    expect(isValidQuantity(value)).toBe(valid);
  });
});
```

The name starts with the case ID from the test plan. CI uses it to check that this case ran.

## An error

The requirement: quantities can be imported from a file, where they are text. Anything that isn't a whole number from 1 to 100 is refused, and the error shows the text.

`read-quantity.ts`:

```ts
import { isValidQuantity } from './quantity.mjs';

export function readQuantity(text: string) {
  const quantity = /^\d+$/.test(text.trim()) ? Number(text) : NaN;
  if (!isValidQuantity(quantity)) throw new RangeError(`Not a quantity from 1 to 100: "${text}"`);
  return quantity;
}
```

`read-quantity.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { readQuantity } from './read-quantity';

describe('readQuantity', () => {
  it.each([
    { text: '1', quantity: 1 },
    { text: ' 100 ', quantity: 100 },
  ])('reads "$text" as $quantity', ({ text, quantity }) => {
    expect(readQuantity(text)).toBe(quantity);
  });

  it.each(['', ' ', '0', '101', '2.5', '12 pieces', '1e2'])('refuses "%s" and shows it in the error', text => {
    expect(() => readQuantity(text)).toThrow(`Not a quantity from 1 to 100: "${text}"`);
  });
});
```

`1e2` looks odd, but it is worth a row. JavaScript reads it as 100, so code that only calls `Number(text)` would accept it.

## A timer

The requirement: search once, 300 ms after the user stops typing.

`search.ts`:

```ts
export function createSearch(search: (query: string) => void) {
  let pending: ReturnType<typeof setTimeout> | undefined;
  return (query: string) => {
    clearTimeout(pending);
    pending = setTimeout(() => search(query), 300);
  };
}
```

`search.spec.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSearch } from './search';

describe('createSearch', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('searches once, 300 ms after the last key press', () => {
    const search = vi.fn<(query: string) => void>();
    const type = createSearch(search);

    type('a');
    vi.advanceTimersByTime(200);
    type('ab');
    vi.advanceTimersByTime(299);
    expect(search).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(search).toHaveBeenCalledExactlyOnceWith('ab');
  });
});
```

The test stops 1 ms before the deadline and checks that nothing has happened yet. A test that only jumps to the end would also pass if the search started too early.

## Run

```sh
npx vitest run --reporter=verbose
```

Expect 15 passed tests: 5 for the limit, 9 for the error and 1 for the timer. In an Angular CLI project use `npx ng test --watch=false --include="**/search.spec.ts"`.

## Check that the tests work

Each of these faults made the named test fail:

| Fault | Failing test |
|---|---|
| `BUG=wrong-limit`, which refuses 100 | `DRAFT_RULE_01 answers true to a quantity of 100` and `reads " 100 " as 100` |
| `Number.isInteger` removed | `DRAFT_RULE_01 answers false to a quantity of 2.5` |
| Only `Number(text)`, without looking at the digits | `refuses "1e2" and shows it in the error` |
| The error doesn't show the text | All seven tests that start with `refuses` |
| `clearTimeout` removed | `searches once, 300 ms after the last key press` |

These tests prove the rule. They don't prove that the page or the API uses it. Test that with `/qa-api` or `/qa-browser`.
