# Checks you can trust

1. [Ways to be green by mistake](#ways-to-be-green-by-mistake)
2. [The cases that must run](#the-cases-that-must-run)
3. [A known bug that waits for its fix](#a-known-bug-that-waits-for-its-fix)
4. [The lowest coverage](#the-lowest-coverage)
5. [Try it before it becomes required](#try-it-before-it-becomes-required)

## Ways to be green by mistake

In the tests. Use the setting of the tool:

| What happened | Playwright | Vitest and Angular | .NET |
|---|---|---|---|
| Nothing matched the filter | Fails by itself, unless `--pass-with-no-tests` is there | Fails by itself, unless `passWithNoTests` is on | Microsoft.Testing.Platform fails by itself. VSTest needs `-- RunConfiguration.TreatNoTestsAsError=true`. |
| Somebody left `.only` in a test | `forbidOnly: !!process.env.CI` | Fails by itself when `CI` is set | |
| A retry hid a failure | `failOnFlakyTests: !!process.env.CI` | Keep `retry` at 0. The report shows a retried test as passed. | Don't retry |
| An important test was deleted, renamed or skipped | [The cases that must run](#the-cases-that-must-run) | The same | The same |

In the pipeline:

| What happened | Fix |
|---|---|
| `continue-on-error: true`, or `\|\| true` behind a command | Remove it |
| A command in front of a pipe failed | GitHub: `shell: bash`. Azure: `set -eo pipefail` as the first line. |
| Azure: a line in the middle of a script failed | `set -e` as the first line. GitHub stops by itself. |
| A job was skipped, because the one before it failed | Make every job required. GitHub counts a skipped job as passed. |
| A path filter left the tests out | No path filters on required checks |
| The report is from an earlier run | Write reports to `$RUNNER_TEMP`, which is empty at the start |
| The tests ran against an old build | `SMOKE_01` compares the build, see `/qa-smoke` |

For Playwright also set `trace: 'retain-on-failure'`. The common setting `on-first-retry` records only the second attempt, and for a flaky test that is the one that passed.

## The cases that must run

A suite can be green although an important test is gone. `check_report.py` compares the report with a list. It needs Python 3.10 or newer and nothing else, so it works in every CI system.

**The case ID is the first word of the test name:**

| Tool | Example |
|---|---|
| Playwright | `test('DRAFT_E2E_01 the second of two people who save …', …)` |
| Vitest and Angular | `it('DRAFT_UI_01 keeps the typed quantity when …', …)` |
| xUnit | `public async Task DRAFT_API_02_RefusesSaveBasedOnOldVersion()`, or the start of `DisplayName` |

An ID has capital letters and digits and ends with a number. `DRAFT-12` works too, except in C# method names. Put a word after it and not another number, because `DRAFT_API_02_404` is read as a different ID. The rows of one test with several inputs share an ID. Two different tests can't.

**The list** has one file for each report, such as `.github/qa/e2e.json`. `pipeline.mjs` writes it:

```json
{
  "required": ["DRAFT_E2E_01", "SMOKE_01"],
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

**The command** runs after the tests have passed:

```sh
python3 .github/qa/check_report.py playwright "$RUNNER_TEMP/e2e.json" .github/qa/e2e.json
```

`playwright` reads Playwright's JSON report, `junit` the one of Vitest and Angular, and `trx` the one of .NET. If you split Playwright into shards, merge them first: `npx playwright merge-reports --reporter=json ./all-blob-reports`.

The check can't tell whether a report is genuine. That's why the files that produce it need code owners.

## A known bug that waits for its fix

A test found a bug, somebody has confirmed it, and the fix comes later. Until then the test would stop every merge. Don't delete it and don't change its expected result. Mark it, with a link to the issue:

| Tool | Mark | When the bug is fixed |
|---|---|---|
| Playwright | `test.fail('DRAFT_E2E_09 …', …)` | The test fails with "Expected to fail, but passed" until somebody removes the mark |
| Vitest and Angular | `it.fails('DRAFT_UI_09 …', …)` | The same, with "Expect test to fail" |
| xUnit | `[Fact(Skip = "https://…")]` | Nothing reminds you, so write it into the issue |

Then take the ID out of `required`. For Playwright and xUnit, also raise `maxSkipped` by one. The report of Vitest shows such a test as passed, so an ID that stays in the list would look fine although the bug is still there.

The fix undoes all of this.

## The lowest coverage

`check_coverage.py` adds up the reports of one job and compares the result with `.github/qa/lowest-coverage.json`. A line counts as covered if any test ran it. Generated code, tests and libraries don't count. The check only stops a fall. How good the tests are is a question for `/qa-mutation`.

If the check blocks, the change added code without tests. Write the test, or lower the number in the same pull request and say why.

The name of the file matters: the usual `.gitignore` of .NET ignores `coverage*.json`.

## Try it before it becomes required

On a branch. Undo each change afterwards.

| Try | Expected |
|---|---|
| A wrong expected value in a required test | The step with the tests fails |
| Skip a required test | `Blocked: 1 skipped or expected to fail, and the list allows 0.` |
| Remove the ID from the name of a required test | `Blocked: required cases didn't run: DRAFT_RULE_01.` |
| A higher number in `lowest-coverage.json` | `Blocked: api: 72.1% of 129 lines are covered. The lowest allowed is 80%.` |
| Playwright: a test that fails only on its first attempt | The step with the tests fails, and the report has a trace of the failed attempt |
| Smoke tests: a wrong build | `SMOKE_01` fails, and the next job doesn't start |
