---
name: qa-ci
description: "Make the tests run by themselves in GitHub Actions or Azure Pipelines: checks for every pull request, smoke tests after a deployment, regression tests every night, mutation tests every week. Also shows whether an existing pipeline can be green by mistake. Use when tests run only on someone's computer, when a green build can't be trusted, or when a pipeline is slow or fails at random."
argument-hint: "[pull requests, smoke, regression, mutation or load tests, or the pipeline to review]"
---
# Run the tests in CI

Load `qa-rules` first, unless it is already loaded. Edit only pipeline files and `.github/qa`, and in a test only the mark for a known bug. Don't start pipelines, change repository settings or handle passwords.

## Open only when needed

| Topic | Chapter |
|---|---|
| Review a pipeline, try one out before its jobs become required, or mark a known bug | [Checks you can trust](references/checks.md) |
| Smoke, regression and load tests against an environment | [After a deployment](references/after-deployment.md) |
| A Playwright suite that takes too long | `playwright-best-practices` → `infrastructure-ci-cd/parallel-sharding.md` |
| GitLab or Jenkins | `playwright-best-practices` → `infrastructure-ci-cd/gitlab.md` or `infrastructure-ci-cd/other-providers.md` |
| Options of `dotnet test` that the script didn't choose | `dotnet-test-runner` → `references/command-mode.md` |

## Checks for every pull request

1. **Let the script write the pipeline.** It finds the tests and uses the commands and versions of this repository:

   ```sh
   node <folder of this skill>/scripts/pipeline.mjs
   ```

   Add `--azure` for Azure Pipelines. Show the output. After approval, run it again with `--apply`. Don't write a pipeline by hand and don't copy one from a chapter.
2. **Work through "Change by hand"** in the output.
3. **Run the commands of each job once** on this computer, with `RUNNER_TEMP` set to an empty folder. A command that fails here also fails there.
4. **Write the measured coverage** into `.github/qa/lowest-coverage.json`. It is no goal. It only stops a fall.
5. **After more tests were added,** run the script again. It lists the cases that `.github/qa` doesn't have yet.

## The other pipelines

Add one at a time, in this order. Copy the file with a shell command, then work through its lines with `CHANGE`.

| When | Tests | File |
|---|---|---|
| After every deployment to the test environment | Smoke: is it worth testing any further? | [smoke.yml](assets/smoke.yml) |
| Every night | Regression: all end-to-end tests | [regression.yml](assets/regression.yml) |
| Every week | Mutation: would the tests notice a fault? | [mutation.yml](assets/mutation.yml), after `/qa-mutation` |

Smoke and regression tests need a test environment, accounts and an agreement with its owner. Read [After a deployment](references/after-deployment.md) first.

## Review a pipeline

1. List the jobs, their commands and which of them are required. Keep what works.
2. Compare them with the table in [Checks you can trust](references/checks.md). Each row is a way to be green by mistake.
3. Name each finding with file, line and the smallest fix, the most serious one first.

## Watch for

- **Code from a pull request gets no passwords** and no access to shared environments. Never run it with `pull_request_target`.
- **Pin every action to a commit.** Chapters from other makers often show tags such as `@v4`, and a tag can be moved.
- **A pull request can change the checks too.** Protect the pipeline files and `.github/qa/` with code owners.
- **Reports can show personal data.** Upload them only when the tests use made-up data, and keep them for a few days.
- **More than 15 minutes is too long** for a pull request. Move rules from browser tests down to faster tests first. Then split the suite.

## Return

1. The files, and what each job proves
2. What was tried on this computer, and what nobody has tried yet
3. What someone with access has to do: required jobs, code owners, accounts
4. The next pipeline from the table above

See [the first pipeline](references/example.md) and [a green check that proves nothing](references/example-review.md).

## Example

`/qa-ci Our tests only run on our own computers. Run them for every pull request. Show me the plan first.`
