# Example: a small Playwright setup

This is the setup of the practice application in `examples/draft-editor` in this kit's repository. Its tests run with these files as they are.

`playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: ci, // A forgotten test.only fails the run.
  retries: ci ? 1 : 0, // The retry shows whether a failure is flaky,
  failOnFlakyTests: ci, // but a test that needs it still fails the run.
  reporter: ci
    ? [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'reports/results.json' }]]
    : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4300',
    trace: 'retain-on-failure', // Keeps the trace of the attempt that failed, even if the retry passes.
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:4300',
    reuseExistingServer: !ci,
  },
});
```

Change `baseURL`, `webServer.command` and `webServer.url` to match your application. For an Angular application that is usually `npm start` and `http://localhost:4200`.

`tests/fixtures.ts` prepares the data and opens the page:

```ts
import { test as base } from '@playwright/test';
export { expect } from '@playwright/test';

type Draft = { id: string; quantity: number; version: number };

export const test = base.extend<{ draft: Draft }>({
  // Every test gets its own draft, so tests can run in parallel. It is removed even if the test fails.
  draft: async ({ request }, use) => {
    const response = await request.post('/api/drafts', { data: { quantity: 10 } });
    const draft: Draft = await response.json();
    await use(draft);
    await request.delete(`/api/drafts/${draft.id}`);
  },

  page: async ({ page, draft }, use) => {
    await page.goto(`/drafts/${draft.id}`);
    await use(page);
  },
});
```

`tests/seed.spec.ts` is the starting point for planning and writing tests. Playwright's own agents use it too:

```ts
import { expect, test } from './fixtures';

// Planning and test generation start from here. The fixture opens a new draft.
test('seed', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Edit draft' })).toBeVisible();
});
```

`.gitignore`:

```text
node_modules/
playwright-report/
reports/
test-results/
.playwright-cli/
```

## Prove that it works

| Check | Command | Expected |
|---|---|---|
| The seed test passes | `npx playwright test tests/seed.spec.ts` | `1 passed` |
| It can fail | Change the heading in the test to `Wrong`, run it and change it back | `1 failed` |
| An empty run fails | `npx playwright test --grep NOPE` | `Error: No tests found` |
| A forgotten `test.only` fails in CI | Add `.only`, run with `CI=1` and remove it | `item focused with '.only' is not allowed` |

In PowerShell, set the variable first: `$env:CI = '1'`.
