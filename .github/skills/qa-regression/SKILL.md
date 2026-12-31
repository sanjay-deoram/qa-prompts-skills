---
name: qa-regression
description: "Regression testing: work out what a change could break, which existing tests cover it, which are missing and what to run before a release. Use with a pull request, diff, dependency upgrade or bug fix, when asked what to retest, or to put together a regression suite."
argument-hint: "[pull request, diff or release] [requirement or bug]"
---
# Find what a change could break

Load `qa-rules` first, unless it is already loaded. Read and search only, unless the user also asks you to run the tests.

## For a change

1. **Get the exact change:** the diff, and the two versions it compares. Start with `git diff --stat <old>...<new>`, then open only the files that matter. Never print the diff of a lockfile or of generated code. If you don't have the diff, ask for it.
2. **Follow each change outward** to callers, shared libraries, API types, database rules, permissions, feature flags, routes, background jobs and CI. Check for deleted, renamed or skipped tests too.
3. **For each effect,** say what a user would notice and which existing test would fail. If none would, describe the smallest new test.
4. **Choose what to run.** Run the tests that cover the change. Run the full suite when shared code, configuration, dependencies or a lockfile changed. Never drop a required check because a file looks unrelated.
5. **Check the proof for a bug fix** with `test-evidence` → `references/test-value-evidence.md`. The same test must fail before the fix and pass after it. For a refactor, the tests should pass on both versions.

## For a release

A regression suite shows that everything important still works.

1. **Choose the cases:** every P0 and P1 case of the test plans, one test for each serious bug that was fixed, and one for each interface to another system.
2. **Tag them** with `{ tag: '@regression' }` in Playwright, as in `playwright-best-practices` → `core/test-tags.md`. For xUnit, use `[Trait("Category", "Regression")]` and `--filter-trait "Category=Regression"`, or the project's own categories.
3. **Leave out** tests that repeat a lower level, tests with mocks if the run is against a deployed environment, and flaky tests until `/qa-triage` has found the cause. Name each important case that is missing because of this.
4. **Run the smoke tests first.** If they fail, the regression run is a waste of time.
5. **Run it** with `npx playwright test --grep @regression`, or let `/qa-ci` do it on a schedule.
6. **Clean up regularly.** Remove tests of features that are gone, and tests that check the same thing twice.

## Return

1. A table: change, possible effect on users, existing test, missing test
2. What to run now, what to add and what can wait. If you ran it, the counts and every failure.
3. What the diff can't tell you, such as code that is only called by configuration

See [a small change that moves dates by a day](references/example.md).

## Example

`/qa-regression Review the attached diff of the shared date formatter. Who else uses it, and what should we retest?`
