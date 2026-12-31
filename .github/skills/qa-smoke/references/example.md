# Example: is this deployment worth testing?

Checked with Playwright 1.66. The files are in `examples/drafts/e2e` in this kit's repository.

```text
/qa-smoke Set up the tests that must pass after every deployment of the drafts application.
Then do a sanity check for the fix of DRAFT_E2E_01.
```

## What has to work

| People need | Test | |
|---|---|---|
| The new build, with its database | `SMOKE_01` | New. It reads the version and the health check of the API. |
| To get in | `SMOKE_02` | New. It signs in on the page, so it also needs the page, the API and the connection between them. |

`tests/smoke.spec.ts`:

```ts
import { accounts } from '../accounts.ts';
import { expect, test } from '../fixtures.ts';

// Smoke tests answer one question after a deployment: is it worth testing any further?
// They change no data, so they may run everywhere.
test.describe('Smoke', { tag: '@smoke' }, () => {
  test('SMOKE_01 the right build runs and reaches its database', async ({ request }) => {
    const version = (await (await request.get('/api/version')).json()) as { build: string };
    expect(version.build).toBe(process.env.API_BUILD ?? 'local');
    await expect(await request.get('/health')).toBeOK();
  });

  test('SMOKE_02 a person can sign in on the page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('textbox', { name: 'User name' }).fill(accounts.editor.user);
    await page.getByRole('textbox', { name: 'Password' }).fill(accounts.editor.password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('heading', { name: 'New draft' })).toBeVisible();
  });
});
```

Both only read, so they can run at any time. Two are enough for this small application. A larger one has three to ten, such as finding a product and paying.

**Left out:** limits, simultaneous saves and errors. They are important, but they were checked before the merge and don't tell you whether the deployment worked.

## The smoke test after a deployment

```sh
BASE_URL=http://localhost:4200 API_BUILD=2026.12.30.1 npx playwright test --grep @smoke
```

```text
  4 passed (684ms)
```

The four are the two tests and the two sign-ins that prepare the other tests. **Go.**

## Would it notice a bad deployment?

| Try | Result |
|---|---|
| The old build is still running | **No go,** `SMOKE_01`: `Expected: "2026.12.30.2"`, `Received: "2026.12.30.1"` |
| The API can't reach its database | **No go,** `SMOKE_01`: `expect(response).toBeOK() failed` for `/health` |
| The API is down | **No go,** the sign-in: `Expected: 200`, `Received: 502`. The other tests don't run. |
| The password of the test account has changed | **No go,** the sign-in: `Expected: 200`, `Received: 401` |
| 100 is refused by mistake | Still green. That is right, because `DRAFT_RULE_01` and `DRAFT_API_01` find this before the merge. |

## The sanity check for one fix

The fix changed how the page handles a refused save. `DRAFT_E2E_01` covers it:

```sh
BASE_URL=http://localhost:4200 API_BUILD=2026.12.30.1 npx playwright test --grep "@smoke|DRAFT_E2E_01"
```

```text
  5 passed (1.2s)
```

**Go.** The fix works in this build, and the regression run can start.

**Next step,** in a new chat: `/qa-ci Run the smoke tests after every deployment to our test environment. Show me the plan first.`
