# Example: one cycle for a bug

```text
/qa-tdd Users can't order 100 items, but 100 is allowed. Show the bug with one failing test before anyone changes the code.
```

## Agree

| | |
|---|---|
| Behaviour | A quantity of 100 is allowed. Source: the requirement "only whole numbers from 1 to 100". |
| Where to test | `isValidQuantity`. The form and the save button both use it. |
| Catches | A wrong limit |
| Misses | A form that doesn't use the function, and a different limit on the server |

The user agrees.

## Red

`quantity.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { isValidQuantity } from './quantity';

describe('isValidQuantity', () => {
  it('allows 100, the highest quantity', () => {
    expect(isValidQuantity(100)).toBe(true);
  });
});
```

```text
$ npx vitest run quantity.spec.ts
 FAIL  quantity.spec.ts > isValidQuantity > allows 100, the highest quantity
AssertionError: expected false to be true // Object.is equality
      Tests  1 failed (1)
```

This is a real red. The function ran and gave the wrong answer. `TypeError: isValidQuantity is not a function` would only have shown that something was missing.

## Hand over

> `isValidQuantity(100)` returns `false`, and the requirement says `true`. The test is in `quantity.spec.ts`. Run it with `npx vitest run quantity.spec.ts`.

The developer changes `value < 100` to `value <= 100` in `quantity.ts`.

## Green

```text
$ npx vitest run quantity.spec.ts --reporter=verbose
 ✓ quantity.spec.ts > isValidQuantity > allows 100, the highest quantity
      Tests  1 passed (1)
```

The test itself didn't change. Then the suite runs and passes too.

## Next

The fix could have moved the limit too far, so the next test is for 101. It passes straight away. To show that it works, run it once with `value <= 101`: it must fail.

**Not covered:** the server's own limit. Use `/qa-api` for that.
