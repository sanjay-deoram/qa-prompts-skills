---
name: qa-ci
description: "Design or review the CI checks that run tests: pull request jobs, required test cases, reports, flaky tests, and smoke, regression or load runs against a deployed test environment. Use for GitHub Actions test workflows, for scheduled test runs, or when a green build can't be trusted."
argument-hint: "[pull request checks, smoke, regression or load run, or existing workflow]"
---
# Run tests in CI

Load `qa-rules` first. Edit workflow and report files only. Don't start workflows, change repository settings or handle passwords.

## Read for the topic

| Topic | Reference |
|---|---|
| Everything below in detail | [Pipeline guide](references/pipeline-guide.md) |
| Playwright on GitHub Actions | `playwright-best-practices` → `infrastructure-ci-cd/github-actions.md` |
| Playwright on GitLab, Azure DevOps or Jenkins | `playwright-best-practices` → `infrastructure-ci-cd/gitlab.md` or `infrastructure-ci-cd/other-providers.md` |
| Splitting a slow Playwright suite | `playwright-best-practices` → `infrastructure-ci-cd/parallel-sharding.md` |
| Which `dotnet test` options the project supports | `dotnet-test-runner` → `references/platform-detection.md` and `references/command-mode.md` |
| Vitest reports | `vitest` → `references/features-reporters.md` |

## Steps

1. **List what runs today:** workflows, jobs, commands, and which jobs are required to merge. Reuse the commands that work.
2. **Look for ways to be green by mistake:** nothing matched a filter, a forgotten `.only`, a skipped case, a hidden retry, an old report, or the wrong build. Close each one with the tool's own setting first. The guide has a table.
3. **Choose the cases that must run** before a merge or release. Add the [report check](scripts/check_report.py) for them. It blocks when a required case is missing, skipped, failed or passed only on a retry.
4. **Start from a template:** [pull request checks](assets/pr.yml), [smoke tests](assets/smoke.yml) after a deployment, or a [regression run](assets/regression.yml) at an agreed time. The guide also covers load tests. Work through every line marked `CHANGE`.
5. **Keep it safe.** Give pull request code no secrets and no access to shared environments. Pin every action to a full commit, use `contents: read` and set a time limit.
6. **List what someone has to try** before a job becomes required, with the result to expect.

## Watch for

- Provider examples often use version tags such as `actions/checkout@v4`. Pin the commit instead, because a tag can be moved.
- `pull_request_target` runs with secrets. Never use it to run code from a pull request.
- A pull request can also change the tests and the check itself. Protect `.github/workflows/` and `.github/qa/` with code owners.
- Reports, traces and screenshots can hold personal data. Upload them only when the tests use made-up data, and keep them for a few days.

## Return

1. The changed files, and what each job proves
2. Ways to be green by mistake that you closed, and any that remain
3. Settings that someone with access has to change
4. The list of things to try, clearly marked as not yet tried

See [a green check that proves nothing](references/example.md).

## Example

`/qa-ci Review our pull request workflow. Could it be green without running the Playwright tests? Suggest the smallest fix.`
