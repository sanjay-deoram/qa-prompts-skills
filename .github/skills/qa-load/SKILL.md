---
name: qa-load
description: "Plan, write or run load and performance tests with k6: many users at once, response times, stress, spikes and long runs. Use when asked for load, stress or performance testing, how many users an application can handle, or why it is slow when it is busy."
argument-hint: "[endpoint or journey] [number of users] [response time that is still good enough]"
---
# Load tests

Load `qa-rules` first, unless it is already loaded.

## Read first

- An existing script in `k6/scripts/`. If there is none: [the example](references/example.md). It covers the usual case, many people who use an HTTP API.

## Open only when needed

| Topic | Chapter by Grafana, the makers of k6 |
|---|---|
| Stress, spike, soak or breakpoint | `k6` → `examples/executors.js` |
| Files, sign-in or other kinds of requests | `k6` → `examples/http.js` |
| A real browser under load | `k6` → `browser-best-practices.md` |
| Anything else, or a script that doesn't work | `k6` → `SKILL.md`. It is long. |

**Get the owner's agreement before you run anything with more than one user** on a machine that isn't your own. Too much load can stop an application for everyone.

## Steps

1. **Agree on the goal,** such as "While 20 people save drafts, 95% of the saves take less than 300 ms and less than 1% fail." Ask how many people really use it at the busiest time. Without a number, a result means nothing.
2. **Choose the kind of test:**

   | Kind | Question | Load |
   |---|---|---|
   | Smoke | Does the script work? | 1 user, always first |
   | Average load | Is it fast enough on a normal day? | The usual number of users |
   | Stress | What happens on the busiest day? | More than usual |
   | Spike | Does it survive a sudden rush and recover? | A jump and back |
   | Soak | Does it get slower over hours? | The usual number, for a long time |
   | Breakpoint | Where is the limit? | Rising until a goal is missed. Stops by itself. |

   Grafana's [guide to test types](https://grafana.com/docs/k6/latest/testing-guides/test-types/) shows the shape of each one. For most teams, average load is the first to automate.
3. **Get permission.** The address must be under "Allowed test targets", and its owner has to agree to the time, the highest load and who can stop the run. Never production. Ask what the journey sets off: emails, payments and other companies' services must go nowhere or be replaced.
4. **Write the script** from the example, and save it in `k6/scripts/`.
   - Turn the goal into `thresholds`, so that a slow application fails the run.
   - Give each request a name with `tags: { name: 'SaveDraft' }` and set a goal for it. An average of everything hides the slow one.
   - `check()` every answer. An error page can be very fast.
   - Give each user separate data, and add `sleep()` for the time a person needs.
   - Create the data in `setup()` and remove it in `teardown()`.
5. **Try it with one user:** `k6 run --vus 1 --iterations 1 <script>`. All checks must pass.
6. **Run it** when the user confirms. Watch the application and the computer that sends the load. Stop when errors rise or the owner asks.
7. **Compare with the goal.** Report the 95th percentile, the errors and the requests per second, not only the average.

## Watch for

- **A misspelled name passes.** A threshold for a name that no request has shows `p(95)=0s` and a green tick. Add `'http_reqs{name:SaveDraft}': ['count>0']`.
- **k6 counts every 4xx and 5xx answer as failed.** If a 409 is expected, declare it with `http.expectedStatuses`. Don't raise the limit for errors.
- **The sending computer can be the slow part.** If its processor is busy, the result says nothing about the application. Results from a laptop don't show what the real servers can handle.
- **Changed data distorts the result.** A test environment with 100 drafts can be fast where the real one with a million is slow. Say how much data there was.
- `k6 cloud run` sends the script and the results to Grafana's service. Don't use it without approval.
- **k6 can download programs by itself,** for `k6 x docs` and for a script that imports `k6/x/…`. Ask first. `K6_AUTO_EXTENSION_RESOLUTION=false` switches it off. Use the [documentation on the web](https://grafana.com/docs/k6/latest/) instead of `k6 x docs`.
- k6 sends anonymous usage data. `--no-usage-report` turns that off.
- k6 is free under the AGPL-3.0 licence, and some companies have rules about it. Ask before you [install it](https://grafana.com/docs/k6/latest/set-up/install-k6/). If the project already uses JMeter, Gatling or another tool, keep it.
- Never disguise the test as a normal browser to get past a protection. Ask the owner to let it through.

For how fast one page loads for one user, use `playwright-best-practices` → `testing-patterns/performance-testing.md`.

## Return

1. The goal, who agreed to it and where the test ran
2. A table: goal, result, met or not
3. What limits the result: the computer, the amount of data, what was replaced
4. The next step. For a missed goal, write a report for the developers with the time, the load and the slow request. Don't guess the cause.

## Example

`/qa-load Test saving a draft at http://127.0.0.1:4300. While 20 people save, 95% of the saves must take less than 300 ms and less than 1% may fail.`
