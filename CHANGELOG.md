# Changelog

Newest first. You get these changes with `git pull`. If your repository has a copy of the kit, copy the folders again and delete the files listed under "Removed".

## 2026-12-30: for applications without tests, and for 1,900 credits a month

**New**

- `/qa-strategy` plans the testing of a whole application: risks, kinds of tests, folders, rules, and a backlog in which every task has its prompt. With it comes a [test architecture](.github/skills/qa-strategy/references/architecture.md) for C#, Angular and Playwright.
- `/qa-mutation` shows which faults your tests wouldn't notice, with Stryker for C# and TypeScript.
- [From no tests to a safety net in eight weeks](.github/qa-kit/ROADMAP.md): a plan for one person, with prompts and a credit budget
- [Make your credits last](.github/qa-kit/CREDITS.md): what a chat costs, which model to choose, and what you can do for free
- Scripts for work that needs no language model. You can also run them yourself, without credits:
  - `/qa-audit` lists applications, tests, pipelines and risky files.
  - `/qa-bootstrap` sets up test projects for C# (xUnit v3, a real PostgreSQL or SQL Server in a container), Angular and Playwright. It works with .NET 8 to 11, Entity Framework Core, Dapper and plain SQL, and puts the tests next to your solution, also in a repository with `backend` and `frontend` or with several services. In the tests of the API, a test sign-in replaces cookies, tokens and Windows accounts. Made-up values replace the addresses in `appsettings.json`, and the tests refuse to use a real database.
  - `/qa-ci` writes the pipeline for pull requests, for GitHub Actions or Azure Pipelines, with the commands of your repository. It knows package feeds and machines of your own.
  - `/qa-mutation` shortens Stryker's report to the faults that matter.
- A [reference application](examples/drafts/README.md) in C#, Angular and Playwright with tests of every kind. The examples in the skills are parts of it, and every one was run.
- Sanity checks after a small fix, in `/qa-smoke`. System and acceptance tests, in `/qa-browser` and `/qa-plan`.
- Tests that record what old code does before somebody changes it, in `/qa-unit`
- `/qa-ci` checks that the coverage doesn't fall, and explains how to mark a bug that has to wait for its fix.
- Two more provider skills: `testcontainers-dotnet` from Testcontainers and `run-stryker` from the Stryker team

**Changed**

- Copilot reads a third to a half less for the same work. Three tasks in Copilot CLI, with a stand-in for the language model and the prices of Claude Sonnet 5.6:

  | Task | Tokens in the chat at the end | Credits for everything that was read |
  |---|---|---|
  | A unit test in C# | 36,000, now 18,000 | 11.2, now 5.5 |
  | An API test in C# | 31,500, now 21,300 | 9.8, now 6.5 |
  | A browser test | 39,700, now 17,900 | 12.4, now 5.5 |

  The model's own answers come on top.

- The copies of the provider skills are now in `.agents/providers`. Copilot no longer lists them as skills of their own, which cost credits with every step. The `/qa-` skills name the chapters that they need.
- C# comes first in the examples of `/qa-unit` and `/qa-api`, and Angular in those of `/qa-mock`. The examples of the practice application are still there, under names such as `example-typescript.md`.
- `/qa-browser` writes a test from the code of the page first. It opens the live page only if that isn't enough.
- The kit's folders contain `.ignore` files, so that text searches in your project don't find the kit.
- The smoke and regression templates need no script of your own any more. `SMOKE_01` checks the build.

**Removed**

- In `.agents`: the folder `skills`. Delete it, or Copilot keeps listing the old copies.
- In `.github/skills/qa-api/references` and `.github/skills/qa-unit/references`: `example-csharp.md`
- In `.github/skills/qa-ci`: `assets/pr.yml`, which a script replaces, and `references/pipeline-guide.md`
- In `.github/skills/qa-mock/references`: `example-angular.md`
- In `.github/skills/qa-plan/assets`: `test-matrix.md`

## 2026-12-30: one agent and 17 skills

**New**

- One agent, `qa-automation-engineer`, for all the work. Before, you had to choose between six roles.
- A skill for every kind of testing. New are `/qa-smoke`, `/qa-load` with k6, `/qa-tdd` and `/qa-explore`.
- Component tests for React and Vue, not only for Angular
- `/qa-api` tests an API with Playwright too, not only in C#. `/qa-mock` also works in the browser and in C#.
- `/qa-plan` has a checklist for edge cases and errors, and says which manual test cases are worth automating.
- Exact copies of 14 provider skills. Copilot can now read them. Before, the kit only linked to its sources.
- Rules for test files that apply by themselves, and a page of project facts for each repository
- A worked example for every skill, and a practice application with unit, API, end-to-end, smoke and load tests and faults that you can switch on
- A workflow template for smoke tests after every deployment
- The MIT licence: anyone can use, change and share the kit free of charge.

**Changed**

- Some skills have a new name:

  | Before | Now |
  |---|---|
  | `qa-angular` | `/qa-component`, and `/qa-unit` for functions |
  | `qa-http`, `qa-contract` | `/qa-mock` |
  | `qa-xunit` | `/qa-unit` |
  | `qa-environment` | `/qa-ci` |

- There is nothing to install any more. Clone the repository and open it next to your project.
- The skills are shorter and refer to the provider's skill instead of repeating it.
- Copilot may use a shared test environment if its owner has allowed it in the project facts. Before, this was never allowed. Production is still never allowed.
- The template for a regression run needs one script of your own instead of five.
- The report check moved to `.github/skills/qa-ci/scripts/check_report.py`. It can now require a case in several browsers.

**Removed**

- `install.mjs`
- In `.github/agents`: `qa-angular`, `qa-browser`, `qa-ci`, `qa-dotnet`, `qa-planner` and `qa-reviewer`
- In `.github/skills`: `qa-angular`, `qa-contract`, `qa-environment`, `qa-http` and `qa-xunit`
- In `.github/qa-kit`: `RULES.md` and the folders `ci`, `examples` and `templates`. Their contents are now in the skills that use them.
