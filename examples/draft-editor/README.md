# Practice application

A small page and API for editing the quantity of a draft, with unit, API, end-to-end, smoke and load tests. Use it to try the agent and the skills without touching a real project. It runs only on your computer and keeps made-up data in memory. It needs nothing but Node.js.

If you work with C# and Angular, you can practise with the [reference application](../drafts/README.md#practise-with-it) too. It needs the .NET SDK and Docker.

## Start

You need Node.js 22.12 or newer.

```sh
npm ci
npx playwright install chromium
npx vitest run
npx playwright test
```

Expect `5 passed` from Vitest and `10 passed` from Playwright. To look at the page yourself, run `npm start` and open http://127.0.0.1:4300.

## Switch on a fault

A good test fails when the application is wrong. Switch on a fault and see which tests notice:

| Fault | What goes wrong | Tests that fail |
|---|---|---|
| `lost-input` | A save that fails clears what the user typed | `DRAFT_E2E_01`, `DRAFT_E2E_02` |
| `silent-failure` | The page says nothing when the connection is lost | `DRAFT_E2E_02` |
| `silent-overwrite` | The API refuses an outdated save but stores it anyway | `DRAFT_E2E_01`, `DRAFT_API_02` |
| `wrong-limit` | 100 is refused, although it is allowed | `DRAFT_RULE_01`, `DRAFT_API_01` |
| `flaky` | Every fifth save fails with 503 | Another Playwright test in every run, but never `DRAFT_E2E_02` |
| `slow-under-load` | Each save waits for the one before it | Only the load test, `DRAFT_LOAD_01` |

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

In VS Code, open this folder, `examples/draft-editor`, as your project. Then choose **File > Add Folder to Workspace…** and select the whole kit, `qa-prompts-skills`. In Copilot CLI, start `copilot` in this folder. Choose the agent `qa-automation-engineer`.

Each exercise is one chat and has an answer that you can check. If it tells you to delete a test, `git restore .` in this folder brings the original back.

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

### 2. Write a unit test

Delete `quantity.spec.ts` and paste:

```text
/qa-unit Test isValidQuantity. Only whole numbers from 1 to 100 are allowed.
Run the tests and show me the results.
```

Expect both sides of each limit, a number that isn't whole, and tests that pass. With `BUG=wrong-limit`, the test for 100 must fail.

### 3. Write an API test

Delete `tests/api/saving-a-draft.spec.ts` and paste:

```text
/qa-api Test saving a draft through the API. Only 1 to 100 is allowed.
A save based on an old version must return 409 and must not change the stored draft.
```

Expect new tests that pass. Run them with `BUG=wrong-limit` and with `BUG=silent-overwrite`. At least one must fail each time.

### 4. Write an end-to-end test from a plan

Delete `tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts` and paste:

```text
/qa-browser Write the scenario DRAFT_E2E_01 from specs/saving-a-draft.plan.md and run it.
```

Expect a new test that passes. Run it with `BUG=lost-input` and with `BUG=silent-overwrite`. It must fail both times.

### 5. Test the errors with mocks

Delete `tests/saving/says-when-draft-was-not-saved.spec.ts` and paste:

```text
/qa-mock Test what the page does when the service is down or the connection is lost. The user must see that nothing was saved and keep what they typed.
```

Expect tests for both errors that pass. With `BUG=lost-input` both must fail. With `BUG=silent-failure` only the one for the lost connection fails.

### 6. Find out why a test is flaky

Run every test five times. The same test sometimes passes and sometimes fails:

```sh
BUG=flaky npx playwright test --repeat-each=5
```

Paste:

```text
/qa-triage The tests fail now and then when I run them with BUG=flaky. Find out why. Don't change the application.
```

Expect the cause to be the application's 503 answers, and no added retry or wait.

### 7. Find a fault that only shows under load

You need [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/). Start the application with `BUG=slow-under-load npm start` and paste:

```text
/qa-load Run the load test for saving a draft against http://127.0.0.1:4300. Is the goal met?
```

Expect a clear no: 95% of the saves should take less than 300 ms, and they take about a second. With one user, the same application looks fine. Stop the application when you are done.

## Files

| File | Purpose |
|---|---|
| `server.mjs`, `quantity.mjs` | The page and the API, and the rule for a valid quantity |
| `quantity.spec.ts` | Unit test for the rule |
| `specs/saving-a-draft.plan.md` | Test plan in Microsoft's format |
| `tests/seed.spec.ts`, `tests/fixtures.ts` | Where planning and generation start: a new draft for every test |
| `tests/saving/` | End-to-end tests: one per file, named after the plan. `@smoke` marks the smoke test. |
| `tests/api/` | API tests, which need no browser |
| `k6/scripts/saving-a-draft.js` | Load test |
| `playwright.config.ts` | Makes a run in CI fail when a test is flaky or `test.only` was forgotten. With `BASE_URL`, the tests use a deployed application instead of starting their own. |
| `vitest.config.ts` | Keeps Vitest away from the tests that belong to Playwright |
