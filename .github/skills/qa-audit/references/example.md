# Example: tests that exist but never run

The repository is made up. It has an Angular application, a .NET API and Playwright tests.

```text
/qa-audit Map the tests in this repository. The journey that matters most is saving a draft.
```

## What is tested today

| Tests | Tool | Command | CI job | Required to merge |
|---|---|---|---|---|
| Browser: `e2e/` | Playwright 1.66 | `npx playwright test` | `e2e` in `nightly.yml` | No |
| API: `api/tests/Drafts.ApiTests` | .NET 10, xUnit v3, Microsoft.Testing.Platform | `dotnet test --solution Drafts.CI.slnf` | **None.** The solution filter leaves it out. | No |
| Developers' unit tests: `api/tests/Drafts.RuleTests` | The same | The same | `api` in `pr.yml` | Yes |
| Developers' unit tests: `web/src/**/*.spec.ts` | Angular 22, Vitest 5 | `npm test` | `web` in `pr.yml` | Yes |

## The journey: saving a draft

| Step | Code | Test that would fail if it broke |
|---|---|---|
| Type a quantity and save it | `web/src/app/draft-editor.ts:24` | `draft-editor.spec.ts:31` |
| Tell the user that a save was refused | `web/src/app/draft-editor.ts:36` | None. The browser tests cover only a save that succeeds. |
| Refuse a save based on an old version | `api/src/Drafts.Api/Program.cs:23` | `DraftApiTests.cs:14`, which CI doesn't run |
| All of it together | | `e2e/saving.spec.ts:8`, at night only |

## The three biggest risks

1. **CI never runs the API tests.** `api/Drafts.CI.slnf` lists `Drafts.RuleTests` but not `Drafts.ApiTests`. The job is green and doesn't mention the missing project. If someone breaks the version check, one user overwrites another's work and nothing warns the team.
2. **The browser tests can't fail.** `nightly.yml:27` sets `continue-on-error: true`, so the job is green whatever happens. The files don't show whether the tests pass today.
3. **Nothing checks what users see after a refused save.** The page could clear the field, and their work would be gone.

## What to do first

| | Task | Prompt |
|---|---|---|
| 1 | Run the API tests that already exist | `/qa-bootstrap CI never runs Drafts.ApiTests, because Drafts.CI.slnf leaves it out. Repair that.` |
| 2 | Let the nightly job fail | `/qa-ci Remove continue-on-error from nightly.yml. What do we have to fix first?` |
| 3 | Test what users see after a refused save | `/qa-browser Test the draft editor when a save is refused with a 409. The user must keep what they typed.` |

## Project facts to check and save

A part of the [facts file](../assets/qa-project.instructions.md). The .NET commands run in the folder `api`.

| Tests | Folder | Run all | Run one | CI job |
|---|---|---|---|---|
| Browser | `e2e` | `npx playwright test` | `npx playwright test saving` | `e2e`, at night |
| API | `api/tests/Drafts.ApiTests` | `dotnet test --project tests/Drafts.ApiTests` | add `--filter-class DraftApiTests` | none |
| Unit and component (developers) | `web` and `api/tests/Drafts.RuleTests` | `npm test` and `dotnet test --project tests/Drafts.RuleTests` | | `web` and `api` |

Shared environments: unknown. `nightly.yml` uses `https://qa.example.com`, but nothing in the repository says who allows that.
