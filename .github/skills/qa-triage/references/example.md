# Example: a test that passed on the retry

```text
/qa-triage DRAFT_E2E_01 passed on a retry in CI. Here is the report. Find out why. Don't change the application.
```

You can repeat this in `examples/draft-editor` in this kit's repository. Its fault `BUG=flaky` makes some saves fail.

## The report

```text
  1 flaky
    [chromium] › tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts:6:3 › Saving a draft › DRAFT_E2E_01 keeps typed quantity when save is refused
  3 passed
```

The job failed although the retry passed, because `failOnFlakyTests` is on.

## Evidence

**1. What happened in the attempt that failed?** The configuration keeps its trace (`trace: 'retain-on-failure'`).

```sh
npx playwright trace open test-results/<test folder>/trace.zip
npx playwright trace actions --errors-only
#   16. 0:00.188  Expect "toBeOK"      ✗
npx playwright trace requests --failed
#    4. 0:00.186  PUT      503      d2e014ab
npx playwright trace close
```

The server refused a save with 503. Nothing was slow and no element was missing.

**2. Is it only this test, or tests disturbing each other?** Every test five times, one at a time:

```sh
BUG=flaky npx playwright test --repeat-each=5 --workers=1
#   4 failed
#   16 passed
```

`DRAFT_E2E_01` failed twice and `DRAFT_E2E_03` twice. Both save through the server. `DRAFT_E2E_02` uses a mocked response and never failed. Only one test ran at a time, so they didn't disturb each other.

**3. Is it always the same cause?** Yes. Each of the four traces contains a `PUT` that was answered with 503.

**4. Does it go away without the fault?** Yes. The same 20 runs against a healthy server: `20 passed`.

## Result

| | |
|---|---|
| Cause | The application. Its API answers some saves with 503. |
| Certainty | High. All four failures show it, and none of the 20 runs without the fault failed. |
| Ruled out | Slow page, wrong locator, parallel tests, shared data |
| The test | Correct. Leave it as it is. |
| Next step | Bug report to the API team, with the trace. The server log should show why it answers 503. |

With a retry and no `failOnFlakyTests`, this job would have been green while one save in four failed.
