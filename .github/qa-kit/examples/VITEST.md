# Vitest · prove a boundary and a timer

Select `qa-angular` and use [qa-vitest](../../skills/qa-vitest/SKILL.md). First attach the requirement, the public export, the test target and a nearby spec.

```text
/qa-vitest Implement tests for isValidQuantity. Only integers 1–100 are accepted. Prove both endpoints, both neighbours and a fraction. Use the real validator. Run the approved local target and report the names that executed.
```

## Try it in a disposable project

These two files work in a TypeScript project already configured for Vitest. The quantity rule comes from [the draft scenario](SCENARIO.md). For the search example assume a separate requirement that the latest query runs once after 300 ms of inactivity. In a real project import the application code and replace these fictional rules with reviewed ones. Never copy the implementation into a product test.

**demo.ts** is a training fixture.

```ts
export function isValidQuantity(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= 100;
}

export function createSearch(search: (query: string) => void) {
  let pending: ReturnType<typeof setTimeout> | undefined;
  return (query: string) => {
    clearTimeout(pending);
    pending = setTimeout(() => search(query), 300);
  };
}
```

**demo.spec.ts** checks both behaviours through their public interfaces.

```ts
import { expect, it, vi } from 'vitest';
import { createSearch, isValidQuantity } from './demo';

it.each([
  { value: 0, valid: false },
  { value: 1, valid: true },
  { value: 100, valid: true },
  { value: 101, valid: false },
  { value: 2.5, valid: false },
])('quantity $value has validity $valid', ({ value, valid }) => {
  expect(isValidQuantity(value)).toBe(valid);
});

it('searches once, 300 ms after the latest input', async () => {
  vi.useFakeTimers();
  try {
    const search = vi.fn<(query: string) => void>();
    const type = createSearch(search);

    type('a');
    await vi.advanceTimersByTimeAsync(200);
    type('ab');
    await vi.advanceTimersByTimeAsync(299);
    expect(search).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('ab');
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
```

The clock belongs to this isolated test. Check the timer count only where the test owns all timers. In a shared framework setup, inspect the relevant observable effect instead.

## Verify the result

This demo was checked with Node 24.24.0 on Vitest 4.1.12 and 5.1.2. Use your project’s approved versions.

In an approved standalone project with the local Vitest executable on the project PATH, run the focused file and then the relevant suite. For a CLI-managed Angular project use its [Angular test target](ANGULAR.md) instead.

```sh
vitest run demo.spec.ts --reporter=verbose
vitest run
```

Expect five boundary cases and one timing case from this file. Confirm actual results and run the configured type check separately. To practice a negative control, change `<= 100` to `< 100` **only in the disposable demo**. The case for 100 must fail. Restore it, then remove `clearTimeout(pending)` in the demo. The early call for `a` must fail the silence check. Restore the fixture and rerun.

The timer case proves when the query starts. It says nothing about which response wins. For that follow-up, use the [overlapping request example](SCENARIO.md) with `/qa-http`.

See [Vitest timers](https://vitest.dev/guide/mocking/timers), [test filtering](https://vitest.dev/guide/filtering) and [Anthony Fu's community reference](../SOURCES.md).
