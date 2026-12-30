# Example: test accounts for parallel runs

```text
/qa-fixtures Our tests share one editor account and fail when they run in parallel. Design accounts and drafts for two runs at the same time.
```

**Why they fail:** every worker signs in as `editor@test.example`. The application allows one session for each account, so each sign-in ends the previous one.

## Data plan

| Data or service | Real or mocked | Used by | How it is created | How the test proves it owns it | Normal clean-up | Clean-up after a crash | What this can't show |
|---|---|---|---|---|---|---|---|
| Editor account | Real, in the test tenant | One worker | `POST /test-accounts`, valid for 4 hours | The ID from the response. The name has the run number and a random part. | The worker deletes it at the end | It expires. An hourly job deletes expired accounts. | How real users register |
| Draft | Real | One test | `POST /api/drafts` as that editor | The ID from the response | The test deletes it | Deleted together with its account | Old drafts with unusual data |
| Email | Mocked | All tests | The mail setting points to a local mailbox | | Not needed | Not needed | That email arrives |

## Checked on paper

| What if | Answer |
|---|---|
| two runs start at the same time? | Every account has a random name, so they can't clash. |
| a test fails and Playwright starts a new worker? | The new worker creates its own account. |
| a run is cancelled halfway? | Nothing is deleted, but the accounts expire after 4 hours. |
| deleting an account is refused? | The run fails and shows the account's ID, even if every test passed. |

**Can't be isolated:** the test tenant has 20 seats. Two runs with 4 workers use 8, plus one for each worker that is restarted. Keep `workers` at 4 or fewer.

## The first fixture to build

It follows the worker fixture in `playwright-best-practices` → `core/fixtures-hooks.md`. The random name, the expiry time and the checked clean-up are added.

```ts
import { randomUUID } from 'node:crypto';
import { expect, test as base } from '@playwright/test';
export { expect };

type Editor = { id: string; name: string; password: string };

export const test = base.extend<{}, { editor: Editor }>({
  // One account for each worker, so parallel tests never sign in as the same person.
  editor: [
    async ({ playwright }, use) => {
      const api = await playwright.request.newContext({ baseURL: process.env.QA_ACCOUNTS_URL });
      const name = `e2e-${process.env.GITHUB_RUN_ID ?? 'local'}-${randomUUID()}`;
      const created = await api.post('/test-accounts', { data: { name, role: 'editor', expiresInHours: 4 } });
      await expect(created).toBeOK();
      const editor: Editor = await created.json();

      await use(editor);

      const deleted = await api.delete(`/test-accounts/${editor.id}`);
      await expect(deleted, `delete test account ${editor.id}`).toBeOK();
      await api.dispose();
    },
    { scope: 'worker' },
  ],
});
```

`/test-accounts` stands for whatever your test environment offers, such as an admin API or a script.

**Next step:** choose the role `qa-browser` and paste `/qa-browser Add this fixture and use it in tests/saving. Show that two runs at the same time pass.`

## Does it work?

Yes. Someone ran it against a small stand-in for the account service with Playwright 1.66:

| Try | Result |
|---|---|
| Two runs at the same time, 3 workers each | 6 accounts created, no clash, none left |
| Two failing tests | 4 accounts created, because Playwright replaces a worker after a failure. None left. |
| The service refuses to delete | `8 passed`, `1 error was not a part of any test`, exit code 1 |
