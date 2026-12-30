# Changelog

Raise the first number when teams have to change something, the second for new commands or advice, and the third for corrections.

## 1.0.0

The first version with a number. It replaces the files from before.

**New**

- Exact copies of 12 provider skills. Copilot can now read them. Before, the kit only linked to them.
- Rules for test files that apply by themselves, and a page of project facts for each repository
- A worked example for every command, and a practice application with faults that you can switch on
- The kit can be installed as a Copilot plugin.
- The installer can upgrade and remove a copy.

**Changed**

- The commands are shorter and refer to the provider's skill instead of repeating it.
- `qa-planner` and `qa-reviewer` can be used by other agents. The roles that can change files start only when a person chooses them.
- Copilot may use a shared test environment if its owner has allowed it in the project facts. Before, this was never allowed. Production is still never allowed.
- The report check moved to `.github/skills/qa-ci/scripts/check_report.py`. It now accepts Vitest tests inside `describe` blocks and can require a case in several browsers.

**Removed**

- `RULES.md`, `PILOT.md` and the folders `ci`, `examples` and `templates` in `.github/qa-kit`. Their contents are now in the commands that use them.

If you copied an earlier version into a repository, delete its `.github/qa-kit` folder and its `qa-` files in `.github/agents` and `.github/skills` before you install this one.
