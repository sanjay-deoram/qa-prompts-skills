# Changelog

Newest first. You get these changes with `git pull`. If your repository has a copy of the kit, copy the folders again and delete the files listed under "Removed".

## 2026-12-30

**New**

- One agent, `qa-automation-engineer`, for all the work. Before, you had to choose between six roles.
- `/qa-api` tests an API with Playwright too, not only in C#.
- `/qa-plan` says which manual test cases are worth automating, and `/qa-browser` automates them.
- Exact copies of eight provider skills. Copilot can now read them. Before, the kit only linked to them.
- Rules for test files that apply by themselves, and a page of project facts for each repository
- A worked example for every skill, and a practice application with browser tests, API tests and faults that you can switch on

**Changed**

- The kit covers the work of a QA automation engineer and nothing else. Unit and component tests are left to the developers.
- There is nothing to install any more. Clone the repository and open it next to your project.
- The skills are shorter and refer to the provider's skill instead of repeating it.
- Copilot may use a shared test environment if its owner has allowed it in the project facts. Before, this was never allowed. Production is still never allowed.
- The template for a regression run needs one script of your own instead of five.
- The report check moved to `.github/skills/qa-ci/scripts/check_report.py`. It reads reports from Playwright and .NET, no longer JUnit files, and can require a case in several browsers.

**Removed**

- `install.mjs`
- In `.github/agents`: `qa-angular`, `qa-browser`, `qa-ci`, `qa-dotnet`, `qa-planner` and `qa-reviewer`
- In `.github/skills`: `qa-angular`, `qa-contract`, `qa-environment`, `qa-http` and `qa-xunit`
- In `.github/qa-kit`: `RULES.md` and the folders `ci`, `examples` and `templates`. Their contents are now in the skills that use them.
