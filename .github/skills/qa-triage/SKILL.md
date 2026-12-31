---
name: qa-triage
description: "Find out why a test failed, or why it fails only now and then: is the test, the data, the environment or the application to blame? Use with a failed CI run, a log, a trace or report, or a flaky test."
argument-hint: "[failed test, log, report or trace] [what changed]"
---
# Find the cause of a failed test

Load `qa-rules` first, unless it is already loaded.

## Look at the smallest evidence first

Logs, reports and traces are long. Never print one. Go down this list only until you know enough:

1. The message of the first failure. In a log, search for it: `gh run view <run> --log-failed | grep -nE -m 20 "Error|Expected|Received|failed"`
2. For Playwright: `error-context.md` next to the trace. It has the failed step and the page at that moment.
3. The test, and the change since the last run that passed
4. The trace or the whole report, for one step or one request

## Open only when needed

| Failure | Chapter |
|---|---|
| A Playwright trace (`trace.zip`) | `playwright-trace` → `SKILL.md` |
| A Playwright test that fails now and then | `playwright-best-practices` → `debugging/flaky-tests.md` |
| A Playwright test that fails every time, and `error-context.md` isn't enough | `playwright-cli` → `references/test-generation.md`, section 3 |
| A test that depends on order, time or other tests, in any language | `test-review` → `references/test-anti-patterns.md` |
| A .NET run that finds no tests or stops without a clear reason | `dotnet-test-runner` → `references/run-tests.md` |

## Steps

1. **Save the first failure** before anyone runs the test again: test name, message, stack trace, report, and commit or build. A later pass doesn't replace it.
2. **Find where it stopped:** setup, action, assertion or clean-up. If many tests failed at the same moment, look at what they share first.
3. **Compare it with the last run that passed:** code, test, data, versions and environment.
4. **Choose the cause that the evidence supports:**

   | Cause | Typical evidence | Next step |
   |---|---|---|
   | The application is wrong | A response or the page contradicts the requirement | Keep the test and report the bug |
   | The test is out of date | The requirement or the page was changed on purpose | Update the test from the requirement |
   | The test doesn't wait properly | It checks before the page has changed, and fails more often on slow machines | Wait for something the user can see |
   | Tests disturb each other | It fails only in parallel or after a certain test | `/qa-fixtures` |
   | The environment failed | Connection refused, missing browser, full disk | Repair it and run again. This run says nothing about the application. |
   | Not known | | Say which evidence is missing |

5. **Prove it.** Change only that one thing, repeat the test, and show that the failure goes away or comes back.
6. **Fix the cause.** Another retry, a longer timeout or a skip only hides it.
7. **Repeat the test again and give the numbers,** such as "0 of 50 failed". If it used to fail once in five runs, five passes prove very little.

## Repeat a test

| Tool | How |
|---|---|
| Playwright | `npx playwright test <file>:<line> --repeat-each=20`, then with `--workers=1` to rule out other tests |
| Vitest 5 | `npx vitest run <file> --repeats=20`, and `--sequence.shuffle` to change the order |
| .NET | Run the filtered test in a loop with `--no-build` |

## Watch for

- With `trace: 'on-first-retry'`, a flaky Playwright test leaves a trace of the retry that passed and nothing about the failure. `retain-on-failure` keeps the attempt that failed.
- If a flaky test must leave the required checks for a while, do it in the open: an issue, an owner and an end date. Its case isn't covered during that time, and reports must say so.
- Logs and traces can contain tokens and personal data. Ask for the relevant part with private data removed.

## Return

1. The cause, how sure you are, and the evidence for it
2. What you ruled out, and how
3. The next step and who should take it. For an application fault, add a bug report.

See [a flaky test traced to its cause](references/example.md).

## Example

`/qa-triage DRAFT_E2E_01 passed on a retry in CI. Here is the report. Find out why. Don't change the application.`
