---
name: qa-review
description: "Review tests for gaps, weak checks and flakiness without changing them. Use for a test pull request, a suite nobody trusts, or the question whether the existing tests would catch a bug."
argument-hint: "[tests, files or pull request] [requirement]"
---
# Review tests

Load `qa-rules` first, unless it is already loaded. Read and search only.

The review is worth more in a new chat, where you don't know the author's arguments. If you wrote the tests in this chat, say so.

## Read first

- `test-review` → `references/test-gap-static.md`: would these tests catch a bug?

## Open only when needed

These chapters are long. Open one only if the user asks that question:

| Question | Chapter |
|---|---|
| What is wrong with this whole suite? | `test-review` → `references/test-anti-patterns.md` |
| Which grade does each test get? | `test-review` → `references/grade-tests.md` |
| Do the assertions check enough? | `test-review` → `references/assertion-quality.md` |
| Is this usual in the language? | `test-review` → `references/lang-dotnet.md` or `references/lang-typescript.md` |

If the user wants proof instead of an opinion, suggest `/qa-mutation`. It costs less than a long review and finds more.

## Steps

1. **Settle the scope:** named tests, files, or a diff. If you have none of these, ask. For a large diff, start with `git diff --stat` and review the riskiest files first.
2. **Read the requirement first,** then the application code, then the test. Starting with the test makes its version of the truth look right.
3. **For each important test, describe one broken version of the application that would still pass.** That is a gap. If you can't find one, name the assertion that rules it out.
4. **Look for what is missing:** edge cases, errors, and a mock that answers in a way the real service never does. `/qa-mock` compares mocks with the real API.
5. **Look for what the change removed:** deleted or skipped tests, weaker assertions, `test.only`, new retries, longer timeouts and snapshots accepted without a reason.
6. **Check the housekeeping:** tests that depend on each other or on shared data, missing clean-up, and real names, passwords or tokens in test data.

## Return

1. **Findings,** most serious first. For each one: file and line, the defect that would slip through, and the smallest fix.
2. **What you checked** and what you couldn't see.
3. **A recommendation:** ready, ready after the fixes, or not enough information. The team decides whether to merge.

You didn't run anything, so write "would pass" and not "passes". `test-evidence` describes how someone can prove a gap by running the test against a faulty version.

See [a review of a test that passes but proves little](references/example.md).

## Example

`/qa-review Would tests/conflict.spec.ts catch it if a refused save lost the user's work? Don't change anything.`
