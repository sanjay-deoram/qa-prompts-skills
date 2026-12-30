# Pipeline guide

1. [Use the tools' own settings](#1-use-the-tools-own-settings)
2. [Check that the required cases ran](#2-check-that-the-required-cases-ran)
3. [Set up the pull request checks](#3-set-up-the-pull-request-checks)
4. [Set up a regression run](#4-set-up-a-regression-run)
5. [Try it before you rely on it](#5-try-it-before-you-rely-on-it)

## 1. Use the tools' own settings

| Green by mistake because | Playwright | Vitest and Angular | .NET |
|---|---|---|---|
| nothing matched the filter | Fails by itself | Fails by itself, unless `passWithNoTests` is on | Microsoft.Testing.Platform fails by itself. For VSTest add `-- RunConfiguration.TreatNoTestsAsError=true`. |
| somebody left `.only` in a test | `forbidOnly: !!process.env.CI` | Fails by itself when `CI` is set | |
| a retry hid a failure | `retries: 1` with `failOnFlakyTests: !!process.env.CI` | Keep `retry` at 0. The JUnit report shows a retried test as a normal pass. | Don't retry required cases |
| fewer tests ran than usual | `minimum` in the report check | `minimum` in the report check | `--minimum-expected-tests` on Microsoft.Testing.Platform, or `minimum` |

For Playwright also set `trace: 'retain-on-failure'`. It keeps the trace of the attempt that failed. The common setting `on-first-retry` records only the retry, and for a flaky test that is the attempt that passed.

## 2. Check that the required cases ran

A suite can be green although an important test was deleted, renamed or skipped. `check_report.py` compares the report with a list of required cases. It needs Python 3.10 or newer and nothing else, so it works in any CI system.

**Name the tests.** The case ID comes first:

| Tool | Example |
|---|---|
| Vitest, Angular and Playwright | `it('DRAFT_UI_01 keeps the typed quantity', …)` |
| xUnit | `public async Task DRAFT_API_02_RefusesSaveBasedOnOldVersion()`, or the start of `DisplayName` |

An ID has capital letters and digits and ends with a number. `DRAFT-12` works too, except in C# method names. Put a word after it and not another number, because `DRAFT_API_02_404` is read as a different ID. Rows of one parameterised test can share an ID. Two different tests can't.

**List the cases** in a file for each job, such as `.github/qa/browser.json`:

```json
{
  "required": ["DRAFT_E2E_01", "DRAFT_E2E_02"],
  "minimum": 40,
  "maxSkipped": 2,
  "projects": ["chromium", "firefox"]
}
```

| Setting | Meaning | If you leave it out |
|---|---|---|
| `required` | Cases that must have passed on the first attempt | Not allowed |
| `minimum` | Fewest tests that must have passed | The number of required cases |
| `maxSkipped` | Most tests that may be skipped or marked as expected to fail | 0 |
| `projects` | Playwright only: every required case must have passed in each of these projects | Any project counts |

**Run it** after the test command has succeeded:

```sh
python3 .github/qa/check_report.py playwright reports/results.json .github/qa/browser.json
```

```text
All required cases passed. 42 passed, 1 skipped.
Blocked: required cases didn't run: DRAFT_E2E_02.
```

The formats are `junit` for Vitest and Angular, `trx` for .NET and `playwright` for Playwright's JSON report. The check can't tell whether a report is genuine, so write reports to an empty folder and protect the files that produce them.

## 3. Set up the pull request checks

1. Copy `assets/pr.yml` to `.github/workflows/qa-pr.yml` and `scripts/check_report.py` to `.github/qa/`. Delete the jobs you don't need.
2. Run each test command on your own computer first. Put the one that works in the workflow.
3. For .NET projects on VSTest, use this command instead:

   ```sh
   dotnet test tests/Drafts.Tests --no-restore --configuration Release \
     --results-directory "$RUNNER_TEMP" --logger "trx;LogFileName=dotnet.trx" \
     -- RunConfiguration.TreatNoTestsAsError=true
   ```

4. Write one list of required cases for each job.
5. Run the check once for each report. If you split Playwright into shards, merge them first and check the merged report:

   ```sh
   PLAYWRIGHT_JSON_OUTPUT_FILE=merged.json npx playwright merge-reports --reporter=json ./all-blob-reports
   ```

6. Add code owners for `.github/workflows/` and `.github/qa/`.
7. Work through [the list below](#5-try-it-before-you-rely-on-it). Then make the jobs required in the branch rules.

With a merge queue, keep the `merge_group` trigger. Without it, required checks never report for a queued change.

## 4. Set up a regression run

This run tests an environment that somebody else deployed. It never deploys anything. Use `/qa-environment` first, and get the owner's agreement on the time, the load and the data.

The workflow calls four scripts that you write for your environment, in `.github/qa/`:

| Script | What it must do | It must fail when |
|---|---|---|
| `check-target.sh` | Check the address and compare the UI and API builds with the expected ones. It changes nothing. | Anything differs or can't be read |
| `reserve.sh` | Book the environment and prepare test accounts and data. Note what it created before it creates the next thing. | The environment is already booked |
| `run.sh` | Run the Playwright tests once against `QA_BASE_URL`, without mocks for the journey under test | A test fails |
| `release.sh` | Remove only what this run created and end the booking. It must also work after a half-finished `reserve.sh`. | Something is left behind |

The build is checked three times: before anything happens, after booking, and after the tests. If somebody deploys during the run, the result belongs to no build and the job fails.

An example of `check-target.sh`, for an application that publishes its build:

```bash
#!/usr/bin/env bash
set -euo pipefail

if [ "$QA_BASE_URL" != "https://qa.example.com" ]; then # CHANGE
  echo "This isn't the test environment." >&2
  exit 1
fi

build() {
  curl --fail --silent --show-error --max-time 10 "$QA_BASE_URL$1" |
    python3 -c 'import json, sys; print(json.load(sys.stdin)["build"])'
}

ui=$(build /version.json) # CHANGE
api=$(build /api/version) # CHANGE
if [ "$ui" != "$QA_UI_BUILD" ] || [ "$api" != "$QA_API_BUILD" ]; then
  echo "Expected UI $QA_UI_BUILD and API $QA_API_BUILD, but found UI $ui and API $api." >&2
  exit 1
fi
```

Settings outside the workflow file:

- The GitHub environment is limited to the default branch, needs approval if your policy says so, and holds the test accounts as secrets.
- The runner can reach the test environment and nothing else. It never runs jobs from pull requests.
- Bookings end by themselves after a while, and a separate job removes old data. If the runner dies, `release.sh` never runs.
- `concurrency` only stops two runs in the same repository. Other repositories need the booking.

## 5. Try it before you rely on it

Do this on a branch, and note each result with a link to the run.

| Try | Expected |
|---|---|
| A wrong expected value in a required test | The test step fails |
| Skip a required test | `1 skipped or expected to fail, and the manifest allows 0` |
| Remove the ID from the name of a required test | `required cases didn't run` |
| A filter that matches nothing | The test step fails |
| Remove the report before the check | `the report is missing or empty` |
| Playwright: a test that fails only on its first attempt | The test step fails, and the report has a trace of the failed attempt |
| Regression: a wrong build ID | The job stops before anything is booked |
| Regression: `release.sh` fails | The job fails, even if all tests passed |
