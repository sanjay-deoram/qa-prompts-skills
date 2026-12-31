# Reference application

This is what a repository can look like after the first weeks with the kit: a small application in C# and Angular with tests of every kind, a test strategy, a backlog and two pipelines. Look here when you want to know where a file belongs or how the parts fit together.

`/qa-bootstrap` creates the same structure in your repository, with your names and your versions. Copying from here by hand isn't needed.

The application: people share drafts. An editor changes the quantity of a draft, a reader only looks at it. Once an hour, a job reminds people by email who haven't saved their draft for seven days.

## Where things are

| Kind of test | Files | Written with |
|---|---|---|
| Unit | `tests/Drafts.UnitTests` | `/qa-unit`, `/qa-mock` |
| Integration, with a real PostgreSQL | `tests/Drafts.IntegrationTests` | `/qa-api` |
| Component | `web/src/app/**/*.spec.ts`, helpers in `web/src/testing` | `/qa-component`, `/qa-mock` |
| End-to-end, through the whole system | `e2e/tests/drafts.spec.ts` | `/qa-browser` |
| Smoke | `e2e/tests/smoke.spec.ts` | `/qa-smoke` |
| Mutation: would the tests notice a fault? | `web/stryker.config.json`, `tests/Drafts.UnitTests/stryker-config.json` | `/qa-mutation` |

| Document or pipeline | File |
|---|---|
| Test strategy: risks, kinds of tests, rules, phases | [docs/testing/strategy.md](docs/testing/strategy.md) |
| Next tasks, each with its prompt | [docs/testing/backlog.md](docs/testing/backlog.md) |
| Acceptance criteria and their test cases | [docs/testing/plans/saving-a-draft.md](docs/testing/plans/saving-a-draft.md) |
| Facts that Copilot reads in every chat | `.github/instructions/qa-project.instructions.md` |
| Checks for every pull request | `.github/workflows/qa-pr.yml`. The cases that must run and the lowest coverage are in `.github/qa`. |
| Mutation tests every week | `.github/workflows/qa-mutation.yml` |

## Run the tests

You need the .NET SDK 10, Node.js 24 or newer, and Docker. Run these commands in this folder:

```sh
dotnet test --solution Drafts.slnx
npm ci --prefix web
npm test --prefix web -- --watch=false
docker compose up --detach --wait db
npm ci --prefix e2e
npm exec --prefix e2e -- playwright install chromium
npm test --prefix e2e
```

Expect 17 passed tests for .NET, 9 for Angular and 7 in the browser.

## Break it

A good test fails when the application is wrong. Make one of these changes, run all tests, and undo it with `git restore .`:

| File | Change | Tests that fail |
|---|---|---|
| `src/Drafts.Domain/QuantityPolicy.cs` | `<= 100` becomes `< 100` | `DRAFT_RULE_01`, `DRAFT_API_01` |
| `src/Drafts.Api/DraftEndpoints.cs` | Remove `&& draft.Version == save.Version` | `DRAFT_API_02`, `DRAFT_API_04`, `DRAFT_E2E_01` |
| `src/Drafts.Api/DraftEndpoints.cs` | Remove `.RequireAuthorization("edit drafts")` behind `MapPut` | `DRAFT_API_03` |
| `src/Drafts.Api/DraftEndpoints.cs` | In `DraftView`, `Quantity` becomes `Amount` | Only the browser tests: `DRAFT_E2E_01`, `DRAFT_E2E_03`, `DRAFT_E2E_04` |
| `src/Drafts.Api/Reminders.cs` | `catch (HttpRequestException error)` becomes `catch (TimeoutException error)` | `DRAFT_MAIL_03` |
| `web/src/app/drafts/draft-page.ts` | In `save()`, add `this.quantity.reset();` after `catch (error) {` | `DRAFT_UI_01`, `DRAFT_E2E_01` |
| `web/src/app/drafts/draft-page.html` | `[disabled]="quantity.invalid \|\| saving()"` becomes `[disabled]="false"` | `DRAFT_UI_02`, `DRAFT_UI_03` |

The fourth change shows why a few browser tests are needed: the API and the page each pass their own tests, but they no longer understand each other.

## Practise with it

In VS Code, open this folder as your project and add the kit to the same window, as in [Your first 15 minutes](../../.github/qa-kit/START.md). In Copilot CLI, start `copilot` in this folder. Choose the agent `qa-automation-engineer`.

Each exercise is one chat. Delete the file, paste the prompt and run the new tests. Then make the change from the table above. If the new tests don't fail, they aren't good enough. `git diff` shows them next to the original, and `git restore .` brings everything back.

| Delete | Paste | Then break |
|---|---|---|
| `tests/Drafts.UnitTests/QuantityPolicyTests.cs` | `/qa-unit Test QuantityPolicy. Only 1 to 100 is allowed. Run the tests and show me the results.` | Row 1 |
| `tests/Drafts.IntegrationTests/DraftApiTests.cs` | `/qa-api Test PUT /api/drafts/{id}. Only 1 to 100 is allowed, and only editors can save. A save based on an old version returns 409 and changes nothing. Of ten saves at the same moment, exactly one is accepted.` | Rows 2 and 3 |
| `web/src/app/drafts/draft-page.spec.ts` | `/qa-mock Test web/src/app/drafts/draft-page.ts. After a 409 and after a 503 the typed quantity stays and a message says that nothing was saved. A double click saves once.` | Rows 6 and 7 |
| `e2e/tests/drafts.spec.ts` | `/qa-browser Two editors open the same draft and both save. The second one must see that somebody else changed it and keep what they typed. Also test the whole journey with the keyboard alone.` | Row 4 |

## What is different in a real project

- The two accounts are made up and stand in `appsettings.Development.json`. A real application asks an identity provider, and test passwords come from the secrets of the pipeline.
- Nothing is deployed here, so the smoke tests run together with the browser tests. With `BASE_URL`, `API_BUILD`, `QA_EDITOR_PASSWORD` and `QA_READER_PASSWORD` they check a deployed environment.
- GitHub runs workflows only from the top folder of a repository. That's why the two here don't start.
