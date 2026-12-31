# Example: limits and an outdated save with Playwright

These tests are in `examples/draft-editor` in this kit's repository, together with the application they test. They use Playwright and need no browser.

The requirements:

- A quantity must be a whole number from 1 to 100. Anything else is answered with 400.
- A save sends the quantity and the version the user started from. If somebody else has saved in the meantime, the API answers 409 with `{"code":"version_conflict"}` and stores nothing.

```text
/qa-api Test saving a draft. Only 1 to 100 is allowed.
A save based on an old version must return 409 and must not change the stored draft.
```

## The tests

`tests/api/saving-a-draft.spec.ts`:

```ts
import { expect, test } from '../fixtures';

test.describe('Saving a draft through the API', () => {
  const limits = [
    { quantity: 0, status: 400, stored: 10 },
    { quantity: 1, status: 200, stored: 1 },
    { quantity: 100, status: 200, stored: 100 },
    { quantity: 101, status: 400, stored: 10 },
  ];

  for (const { quantity, status, stored } of limits) {
    test(`DRAFT_API_01 answers ${status} to a quantity of ${quantity}`, async ({ draft, request }) => {
      const saved = await request.put(`/api/drafts/${draft.id}`, { data: { quantity, version: draft.version } });
      expect(saved.status()).toBe(status);

      const read = await request.get(`/api/drafts/${draft.id}`);
      expect(await read.json()).toMatchObject({ quantity: stored });
    });
  }

  test('DRAFT_API_02 refuses a save based on an old version', async ({ draft, request }) => {
    const first = await request.put(`/api/drafts/${draft.id}`, { data: { quantity: 11, version: draft.version } });
    await expect(first).toBeOK();

    const second = await request.put(`/api/drafts/${draft.id}`, { data: { quantity: 12, version: draft.version } });
    expect(second.status()).toBe(409);
    expect(await second.json()).toEqual({ code: 'version_conflict' });

    // The answer alone doesn't prove what was stored.
    const read = await request.get(`/api/drafts/${draft.id}`);
    expect(await read.json()).toMatchObject({ quantity: 11, version: draft.version + 1 });
  });
});
```

- `draft` is a fixture from `tests/fixtures.ts`. It creates a new draft with a quantity of 10 for every test and deletes it afterwards. The file is in this kit's practice application, `examples/draft-editor`.
- `request` takes the address from `baseURL` in `playwright.config.ts`, so the same tests run on your computer and against a test environment.
- Every test reads the draft again, because the answer to a save doesn't prove what was stored.
- The tests for 1 and 100 make sure that the API doesn't simply refuse everything.

## Run

```sh
npx playwright test tests/api
```

Expect `5 passed`.

## Check that the tests work

The application has faults that you can switch on. Each of these made the named test fail:

| Start the tests with | Fault in the API | Failing test and message |
|---|---|---|
| `BUG=wrong-limit` | Refuses 100 | `DRAFT_API_01`, only for 100: `Expected: 200`, `Received: 400` |
| `BUG=silent-overwrite` | Answers 409 but stores the change anyway | `DRAFT_API_02`: `- "quantity": 11`, `+ "quantity": 12` |

Only the last check of `DRAFT_API_02`, which reads the draft again, catches the second fault.

**Not covered:** permissions, because this application has no sign-in, and two saves at exactly the same moment. The [C# example](example.md) tests both.
