# Practice application

A small page and API for editing the quantity of a draft, with browser and API tests in Playwright. Use it to try the agent and the skills without touching a real project. It runs only on your computer, keeps made-up data in memory and has no dependencies except Playwright.

## Start

You need Node.js 22 or newer.

```sh
npm ci
npx playwright install chromium
npx playwright test
```

Expect `9 passed`. To look at the page yourself, run `npm start` and open http://127.0.0.1:4300.

## Switch on a fault

A good test fails when the application is wrong. Switch on a fault and see which tests notice:

| Fault | What goes wrong | Tests that fail |
|---|---|---|
| `lost-input` | A refused save clears what the user typed | `DRAFT_E2E_01`, `DRAFT_E2E_02` |
| `silent-overwrite` | The API refuses an outdated save but stores it anyway | `DRAFT_E2E_01`, `DRAFT_API_02` |
| `wrong-limit` | The API refuses 100, the highest quantity allowed | `DRAFT_API_01` |
| `flaky` | Every fifth save fails with 503 | Another one in every run, but never `DRAFT_E2E_02` |

```sh
BUG=lost-input npx playwright test
```

In PowerShell:

```powershell
$env:BUG = 'lost-input'
npx playwright test
Remove-Item Env:BUG
```

If you started the application yourself, stop it first. Otherwise the tests use that copy.

## Exercises

Open this kit's repository in VS Code, not only this folder, and choose the agent `qa-automation-engineer`. Run the shell commands in `examples/draft-editor`. Each exercise has an answer that you can check.

### 1. Find a bug by exploring

Start the application with a fault:

```sh
BUG=lost-input npm start
```

In PowerShell: `$env:BUG = 'lost-input'; npm start`

Paste:

```text
/qa-explore Open http://127.0.0.1:4300 as two people who edit the same draft.
Does either of them lose work? You may save drafts.
```

Expect a bug report: after the refused save, the second person's quantity is gone. Before you go on, stop the application with Ctrl+C. In PowerShell, also run `Remove-Item Env:BUG`.

### 2. Write a browser test from a plan

Delete `tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts` and paste:

```text
/qa-browser In examples/draft-editor, write the scenario DRAFT_E2E_01
from specs/saving-a-draft.plan.md and run it.
```

Expect a new test that passes. Run it with `BUG=lost-input` and with `BUG=silent-overwrite`. It must fail both times. To get the original test back, run `git restore tests/saving`.

### 3. Write an API test

Delete `tests/api/saving-a-draft.spec.ts` and paste:

```text
/qa-api In examples/draft-editor, test saving a draft through the API. Only 1 to 100 is allowed.
A save based on an old version must return 409 and must not change the stored draft.
```

Expect new tests that pass. Run them with `BUG=wrong-limit` and with `BUG=silent-overwrite`. At least one must fail each time. To get the original tests back, run `git restore tests/api`.

### 4. Find out why a test is flaky

Run every test five times. The same test sometimes passes and sometimes fails:

```sh
BUG=flaky npx playwright test --repeat-each=5
```

Paste:

```text
/qa-triage The tests in examples/draft-editor fail now and then when I run them with BUG=flaky.
Find out why. Don't change the application.
```

Expect the cause to be the application's 503 answers, and no added retry or wait.

## Files

| File | Purpose |
|---|---|
| `server.mjs` | The page and the API |
| `specs/saving-a-draft.plan.md` | Test plan in Microsoft's format |
| `tests/seed.spec.ts`, `tests/fixtures.ts` | Where planning and generation start: a new draft for every test |
| `tests/saving/` | Browser tests: one per file, named after the plan |
| `tests/api/` | API tests, which need no browser |
| `playwright.config.ts` | Makes a run in CI fail when a test is flaky or `test.only` was forgotten. With `BASE_URL`, the tests use a deployed application instead of starting their own. |
