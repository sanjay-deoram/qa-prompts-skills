---
name: qa-smoke
description: "Choose, write or run smoke tests and sanity checks: a few quick checks right after a deployment that show whether the application works at all, or whether the one thing that was just changed works in this build. Use for smoke tests, for sanity tests after a small fix, for a check after a release, or to decide whether a new build is worth testing."
argument-hint: "[smoke or sanity] [application or environment] [what people can't do without, or what was changed]"
---
# Smoke tests and sanity checks

Load `qa-rules` first, unless it is already loaded.

Both run in a deployed environment, take minutes and end with go or no go. They answer different questions:

| | Smoke | Sanity |
|---|---|---|
| Question | Is this build worth testing at all? | Does the thing that we just changed work in this build? |
| When | After every deployment | After a small fix or a late change |
| What runs | The same three to ten tests every time, tag `@smoke` | The smoke tests, then the cases of the change by their IDs |
| New tests | Only if a part has none | None. The change already brought its test. |

## Read first

- The project's smoke tests, if it has any. If not: [the example](references/example.md). `/qa-bootstrap e2e` creates the first two.

## Open only when needed

- How tags work in Playwright, if the project has none yet: `playwright-best-practices` → `core/test-tags.md`

## Set up smoke tests

1. **List what people can't do without,** such as signing in, finding a product and paying. Ask if you don't know.
2. **Check the build first.** Compare the version that the application reports with the one that was deployed. Otherwise you may be testing the old one.
3. **Go through every part once:** the page, the API, the database and the sign-in. A deployment can break any of them, for example with a wrong address, a missing setting or a database change that didn't run.
4. **Find a test for each one.** Tag a good test that exists with `{ tag: '@smoke' }`. Write a new one with `/qa-browser` or `/qa-api` only where there is none.
5. **Make each test safe to repeat.** It uses its own data and removes it, or only reads. It uses no mocks, because a mock would hide the fault that you are looking for.
6. **Run them against the deployed application.** The address must be in the project facts under "Allowed test targets".

   ```sh
   BASE_URL=<address> API_BUILD=<build> npx playwright test --grep @smoke
   ```

7. **Give a clear answer:** go or no go. If a check failed, say what users can't do.

## Do a sanity check

1. Read the change, and find the case IDs that cover it: in the plan, the pull request or the test names.
2. Add the one or two cases next to it that use the same code.
3. Run them together with the smoke tests: `--grep "@smoke|DRAFT_E2E_01"`. If the change can only be seen in the API, use its API test.
4. If no case covers the change, say so. That is a gap: `/qa-regression` finds the smallest test for it.

A sanity check doesn't replace the regression run. It decides whether that run is worth starting.

## What doesn't belong here

| Leave out | Where it belongs |
|---|---|
| Limits, wrong input and rare errors | The checks before the merge, and `/qa-regression` |
| Tests with mocks | The checks before the merge: `/qa-ci` |
| Many users at once | `/qa-load` |
| A test that fails now and then | `/qa-triage`. People stop believing a smoke test that is sometimes red. |

## Watch for

- Don't retry. A deployment where every fifth save fails isn't healthy, and a retry would hide it.
- Keep the whole run under five minutes. When it takes longer, take something out.
- A page that opens proves little. It can come from a cache while the API behind it is down.
- To run them after every deployment, use `/qa-ci`. It has a workflow for that.
- After a release to production, only the people who are responsible for it decide what may run there. This kit never tests production.

## Return

1. A table: what has to work, the test for it, new or existing
2. The command, the counts, how long it took, and go or no go
3. What these checks don't cover

## Example

`/qa-smoke Set up the tests that must pass after every deployment of the drafts application. Then do a sanity check for the fix of DRAFT_E2E_01.`
