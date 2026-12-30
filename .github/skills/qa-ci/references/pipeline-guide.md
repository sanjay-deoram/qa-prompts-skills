# Pipeline guide

1. [Use the tools' own settings](#1-use-the-tools-own-settings)
2. [Check that the required cases ran](#2-check-that-the-required-cases-ran)
3. [Set up the pull request checks](#3-set-up-the-pull-request-checks)
4. [Set up a smoke, regression or load run](#4-set-up-a-smoke-regression-or-load-run)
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
| Playwright | `test('DRAFT_E2E_01 keeps typed quantity when save is refused', …)` |
| Vitest and Angular | `it('DRAFT_UI_01 keeps the typed quantity', …)` |
| xUnit | `public async Task DRAFT_API_02_RefusesSaveBasedOnOldVersion()`, or the start of `DisplayName` |

An ID has capital letters and digits and ends with a number. `DRAFT-12` works too, except in C# method names. Put a word after it and not another number, because `DRAFT_API_02_404` is read as a different ID. Rows of one parameterised test can share an ID. Two different tests can't.

**List the cases** in a file for each job, such as `.github/qa/playwright.json`:

```json
{
  "required": ["DRAFT_E2E_01", "DRAFT_API_02"],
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
python3 .github/qa/check_report.py playwright reports/results.json .github/qa/playwright.json
```

```text
All required cases passed. 42 passed, 1 skipped.
Blocked: required cases didn't run: DRAFT_API_02.
```

Use `playwright` for Playwright's JSON report, `junit` for Vitest and Angular, and `trx` for .NET. The check can't tell whether a report is genuine, so write reports to an empty folder and protect the files that produce them.

## 3. Set up the pull request checks

1. Copy `assets/pr.yml` to `.github/workflows/qa-pr.yml` and `scripts/check_report.py` to `.github/qa/`. Delete the jobs you don't need.
2. Run each test command on your own computer first. Put the one that works in the workflow.
3. Two commands depend on the project. For Vitest without Angular:

   ```sh
   npx vitest run --reporter=default --reporter=junit --outputFile.junit="$RUNNER_TEMP/unit.xml"
   ```

   For .NET projects on VSTest:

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

## 4. Set up a smoke, regression or load run

These runs test an environment that somebody else deployed. They never deploy anything.

**Agree with the owner of the environment first:**

- the address, the time of the run and the load
- the test accounts, one for each role and parallel worker
- that email, payments and notifications go nowhere or to a sandbox
- that nobody deploys during the run

**Set up the regression run:**

1. Read the address from a variable in `playwright.config.ts`, and don't start the application when it is set:

   ```ts
   use: { baseURL: process.env.BASE_URL || 'http://localhost:4200' },
   webServer: process.env.BASE_URL ? undefined : { command: 'npm start', url: 'http://localhost:4200' },
   ```

2. Tag the tests that may run there: `test('DRAFT_E2E_03 saves with keyboard only', { tag: '@regression' }, …)`. They use no mocks for the journey under test, and each one removes its own data. `/qa-fixtures` helps with accounts and with data that a crashed run leaves behind.
3. Copy `assets/regression.yml` to `.github/workflows/qa-regression.yml`.
4. Write `.github/qa/check-build.sh`. It checks the address and compares the UI and API builds with the ones you want to test. It changes nothing and fails when anything differs or can't be read. The workflow runs it before and after the tests, because a result belongs to no build if somebody deployed in between. An example, for an application that publishes its build:

   ```bash
   #!/usr/bin/env bash
   set -euo pipefail

   if [ "$BASE_URL" != "https://qa.example.com" ]; then # CHANGE
     echo "This isn't the test environment." >&2
     exit 1
   fi

   build() {
     curl --fail --silent --show-error --max-time 10 "$BASE_URL$1" |
       python3 -c 'import json, sys; print(json.load(sys.stdin)["build"])'
   }

   ui=$(build /version.json) # CHANGE
   api=$(build /api/version) # CHANGE
   if [ "$ui" != "$UI_BUILD" ] || [ "$api" != "$API_BUILD" ]; then
     echo "Expected UI $UI_BUILD and API $API_BUILD, but found UI $ui and API $api." >&2
     exit 1
   fi
   ```

**Set up the smoke tests after every deployment:**

1. Do steps 1, 2 and 4 of the regression run. The tag is `@smoke`.
2. Copy `assets/smoke.yml` to `.github/workflows/qa-smoke.yml` and list the required cases in `.github/qa/smoke.json`.
3. Call it from the workflow that deploys. Tell it which build to expect, and pass the password, because a called workflow doesn't get it by itself:

   ```yaml
     smoke:
       needs: deploy # CHANGE: the job that deploys to the test environment
       uses: ./.github/workflows/qa-smoke.yml
       with:
         build: ${{ github.sha }} # CHANGE: the build that was deployed
       secrets:
         QA_PASSWORD: ${{ secrets.QA_PASSWORD }}
   ```

4. Add `needs: smoke` to the job that comes next, such as the release. Without it, a failed smoke test stops nothing.

**Load tests:** start them by hand with `workflow_dispatch` at the time that you agreed with the owner, never for a pull request. Install k6 with Grafana's [setup action](https://github.com/grafana/setup-k6-action), pinned to a commit, and run `k6 run --no-usage-report k6/scripts/<name>.js`. If a goal is missed, k6 ends with exit code 99 and the job fails. You don't need the report check, because the goals are in the script.

**Settings outside the workflow file:**

- The GitHub environment is limited to the default branch and needs approval if your policy says so. It holds the address and builds as variables and the test accounts as secrets.
- The runner can reach the test environment and nothing else. It never runs jobs from pull requests.
- `concurrency` only stops two runs in the same repository. If other teams use the environment, agree on a time.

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
| Smoke and regression: a wrong build ID | The job stops before any test runs |
| Smoke: a failed test | The next job of the release doesn't start |
