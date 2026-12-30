---
name: qa-regression
description: "Work out what a code change could break, which existing tests cover it and which are missing. Use with a pull request, diff, dependency upgrade or bug fix, or when asked what to retest before a release."
argument-hint: "[pull request or diff] [requirement or bug]"
---
# Find what a change could break

Role: `qa-planner`. Load `qa-rules` first. Read and search only.

## Steps

1. **Get the exact change:** the diff, and the two versions it compares. If you don't have it, ask for it. The current files alone don't show what changed.
2. **Follow each change outward** to callers, shared libraries, generated clients, API types, database rules, permissions, feature flags, routes, background jobs and CI. Check for deleted, renamed or skipped tests too.
3. **For each effect,** say what a user would notice and which existing test would fail. If none would, describe the smallest new test.
4. **Choose what to run.** Run the tests that cover the change. Run the full suite when shared code, configuration, dependencies or a lockfile changed. Never drop a required check because a file looks unrelated.
5. **Check the proof for a bug fix** with `test-evidence` → `references/test-value-evidence.md`. The same test must fail before the fix and pass after it. For a refactor, the tests should pass on both versions.

## Return

1. A table: change, possible effect on users, existing test, missing test
2. What to run now, what to add and what can wait
3. What the diff can't tell you, such as code that is only called by configuration

See [a small change that moves dates by a day](references/example.md).

## Example

`/qa-regression Review the attached diff of the shared date formatter. Who else uses it, and what should we retest?`
