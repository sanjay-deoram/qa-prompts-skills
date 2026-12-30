# Changelog

Newest first. You get these changes with `git pull`. If your repository has a copy of the kit, copy the folders again and delete the files listed under "Removed".

## 2026-12-30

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
