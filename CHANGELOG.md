# Changelog

Newest first. You get these changes with `git pull`. If your repository has a copy of the kit, copy the folders again and delete the files listed under "Removed".

## 2026-12-30

**New**

- Exact copies of 12 provider skills. Copilot can now read them. Before, the kit only linked to them.
- Rules for test files that apply by themselves, and a page of project facts for each repository
- A worked example for every command, and a practice application with faults that you can switch on

**Changed**

- There is nothing to install any more. Clone the repository and open it next to your project.
- The commands are shorter and refer to the provider's skill instead of repeating it.
- `qa-planner` and `qa-reviewer` can be used by other agents. The roles that can change files start only when a person chooses them.
- Copilot may use a shared test environment if its owner has allowed it in the project facts. Before, this was never allowed. Production is still never allowed.
- The report check moved to `.github/skills/qa-ci/scripts/check_report.py`. It now accepts Vitest tests inside `describe` blocks and can require a case in several browsers.

**Removed**

- `install.mjs`
- `RULES.md` and the folders `ci`, `examples` and `templates` in `.github/qa-kit`. Their contents are now in the commands that use them.
