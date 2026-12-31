# Example: the service is down or the connection is lost, in a browser

This test is in `examples/draft-editor` in this kit's repository, together with the application.

The requirement: if a save fails for any reason, the user sees that nothing was saved and keeps what they typed.

```text
/qa-mock Test what the draft page does when the service is down or the connection is lost.
The user must see that nothing was saved and keep what they typed.
```

## The test

`tests/saving/says-when-draft-was-not-saved.spec.ts`:

```ts
// spec: specs/saving-a-draft.plan.md
// seed: tests/seed.spec.ts
import type { Route } from '@playwright/test';
import { expect, test } from '../fixtures';

const failures = [
  { reason: 'the service is down', fail: (route: Route) => route.fulfill({ status: 503 }) },
  { reason: 'the connection is lost', fail: (route: Route) => route.abort() },
];

test.describe('Saving a draft', () => {
  for (const { reason, fail } of failures) {
    test(`DRAFT_E2E_02 says when draft was not saved because ${reason}`, async ({ page }) => {
      const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
      await expect(quantity).toHaveValue('10');

      // 1. The service is down, or the connection is lost
      await page.route('**/api/drafts/*', fail);

      // 2. Type 12 and select Save
      await quantity.fill('12');
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByRole('alert')).toHaveText('Not saved. Try again.');
      await expect(quantity).toHaveValue('12');
    });
  }
});
```

- The page is opened with the real API. Only the save is replaced, right before it is sent.
- The two failures look the same to a user but not to the code. A 503 is an answer. After `route.abort()` there is no answer at all, and `fetch` throws an error.
- The test checks the message and the field. A message alone would hide that the page has thrown away what the user typed.

`page` comes from `tests/fixtures.ts` and opens a new draft with a quantity of 10. The file is in this kit's practice application, `examples/draft-editor`.

## Run

```sh
npx playwright test says-when-draft-was-not-saved
```

Expect `2 passed`.

## Check that the test works

The application has faults that you can switch on. These two make the test fail:

| Start the tests with | Fault | Failing test and message |
|---|---|---|
| `BUG=silent-failure` | When the connection is lost, the page says nothing | Only `the connection is lost`: `Expected: "Not saved. Try again."`, `element(s) not found` |
| `BUG=lost-input` | After a failed save, the field shows the old quantity | Both: `Expected: "12"`, `Received: "10"` |

The first fault is common. The code looks at `response.ok` but doesn't expect that there is no response.

**The case where everything works** is `DRAFT_E2E_03`, which saves through the real API.

**Not shown:** whether the real API answers 503 when it is down. The mock says so because the test told it to.
