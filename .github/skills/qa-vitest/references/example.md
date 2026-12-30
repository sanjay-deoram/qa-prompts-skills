# Example: a limit and a timer

Checked on Vitest 5.1.2 and 4.1.12.

## A limit

The requirement: only whole numbers from 1 to 100 are allowed.

```text
/qa-vitest Test isValidQuantity. Only whole numbers from 1 to 100 are allowed. Run the tests and show me the results.
```

`quantity.ts` is the code under test:

```ts
export function isValidQuantity(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= 100;
}
```

`quantity.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { isValidQuantity } from './quantity';

describe('isValidQuantity', () => {
  it.each([
    { value: 0, valid: false },
    { value: 1, valid: true },
    { value: 100, valid: true },
    { value: 101, valid: false },
    { value: 2.5, valid: false },
  ])('$value is valid: $valid', ({ value, valid }) => {
    expect(isValidQuantity(value)).toBe(valid);
  });
});
```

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
npx vitest run quantity.spec.ts search.spec.ts --reporter=verbose
```

Expect six passed tests. In an Angular CLI project use `npx ng test --watch=false --include="**/quantity.spec.ts"`.

## Check that the tests work

Each of these faults made the named test fail:

| Fault | Failing test |
|---|---|
| `value < 100` instead of `value <= 100` | `100 is valid: true` |
| `Number.isInteger` removed | `2.5 is valid: false` |
| `clearTimeout` removed | `searches once, 300 ms after the last key press` |

The timer test shows when the search starts. It doesn't show which response wins if two overlap. Use `/qa-http` for that.
