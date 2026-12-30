---
name: qa-smoke
description: "Choose, write or run smoke tests: a few quick checks right after a deployment that show whether the application works at all. Use for smoke tests, sanity checks, a check after a release, or to decide whether a new build is worth testing."
argument-hint: "[application or environment] [what people can't do without]"
---
# Smoke tests

Load `qa-rules` first, then `playwright-best-practices` → `core/test-tags.md`.

A smoke test answers one question: is this build worth testing? It must be quick, and everyone must be able to trust it.

## Steps

1. **List what people can't do without,** such as signing in, finding a product and paying. Three to ten things are enough. Ask if you don't know.
2. **Find a test for each one.** Tag a good test that exists with `{ tag: '@smoke' }`. Write a new one with `/qa-browser` or `/qa-api` only where there is none.
3. **Go through every part once:** the page, the API, the database and the sign-in. A deployment can break any of them, for example with a wrong address, a missing setting or a database change that didn't run.
4. **Make each test safe to repeat.** It uses its own data and removes it, or only reads. It uses no mocks, because a mock would hide the fault that you are looking for.
5. **Check the build first.** Compare the version that the application reports with the one that was deployed. Otherwise you may be testing the old one.
6. **Run them against the deployed application:** `BASE_URL=<address> npx playwright test --grep @smoke`. The address must be allowed in the project facts.
7. **Give a clear answer:** go or no go. If a check failed, say what users can't do.

## What doesn't belong here

| Leave out | Where it belongs |
|---|---|
| Limits, wrong input and rare errors | The regression run: `/qa-regression` |
| Tests with mocks | The checks before the merge: `/qa-ci` |
| Many users at once | `/qa-load` |
| A test that fails now and then | `/qa-triage`. People stop believing a smoke test that is sometimes red. |

## Watch for

- Don't retry. A deployment where every fifth save fails isn't healthy, and a retry would hide it.
- Keep the whole run under five minutes. When it takes longer, take something out.
- A page that opens proves little. It can come from a cache while the API behind it is down. Do something and check the result after a reload.
- To run them after every deployment, use `/qa-ci`. It has a workflow for that.
- After a release to production, only the people who are responsible for it decide what may run there. This kit never tests production.

## Return

1. A table: what has to work, the test for it, new or existing
2. The command, the counts, how long it took, and go or no go
3. What the smoke tests don't cover

See [a smoke test for the practice application](references/example.md).

## Example

`/qa-smoke Choose the tests that must pass after every deployment of the draft editor, tag them and run them.`
