# After a deployment

Smoke, regression and load tests run against an environment that somebody else deployed. They never deploy anything.

1. [Agree on it first](#agree-on-it-first)
2. [Smoke tests after every deployment](#smoke-tests-after-every-deployment)
3. [Regression tests every night](#regression-tests-every-night)
4. [Load tests](#load-tests)
5. [What someone with access has to set up](#what-someone-with-access-has-to-set-up)
6. [The same in Azure Pipelines](#the-same-in-azure-pipelines)

## Agree on it first

With the owner of the environment:

- the address, the time of the run and the load
- the test accounts, one for each role
- that email, payments and notifications go nowhere or to a sandbox
- that nobody deploys during the run

The tests have to be ready for it:

- `playwright.config.ts` reads `BASE_URL`, and starts nothing when it is set. The configuration from `/qa-bootstrap` does that.
- `SMOKE_01` compares the build with `API_BUILD`. For that, the application needs an address that shows its build, such as `/api/version`. `/qa-smoke` writes the test.
- Tests with the tag `@regression` use no mocks, create their own data and remove it. `/qa-fixtures` helps with that.

## Smoke tests after every deployment

1. Copy `assets/smoke.yml` to `.github/workflows/qa-smoke.yml`, and list the cases in `.github/qa/smoke.json`.
2. Call it from the workflow that deploys. A called workflow gets no passwords by itself, so pass them on:

   ```yaml
     smoke:
       needs: deploy # CHANGE: the job that deploys to the test environment
       uses: ./.github/workflows/qa-smoke.yml
       with:
         build: ${{ github.sha }} # CHANGE: the build that was deployed
       secrets:
         QA_EDITOR_PASSWORD: ${{ secrets.QA_EDITOR_PASSWORD }}
         QA_READER_PASSWORD: ${{ secrets.QA_READER_PASSWORD }}
   ```

3. Add `needs: smoke` to the job that comes next, such as the release. Without it, a failed smoke test stops nothing.

## Regression tests every night

1. Copy `assets/regression.yml` to `.github/workflows/qa-regression.yml`, and list the cases in `.github/qa/regression.json`.
2. The workflow writes down which build it tests, and checks at the end that the build is still the same. If somebody deployed in between, the result belongs to no build.
3. **Decide who looks at it every morning,** and what happens when it is red. A run that nobody reads finds nothing. `/qa-triage` helps to sort failures.

## Load tests

Start them by hand with `workflow_dispatch`, at the time that you agreed on, and never for a pull request. Install k6 with Grafana's [setup action](https://github.com/grafana/setup-k6-action), pinned to a commit, and run `k6 run --no-usage-report k6/scripts/<name>.js`. If a goal is missed, k6 ends with exit code 99 and the job fails.

## What someone with access has to set up

- **A GitHub environment** that only the default branch may use. It holds the address as a variable and the passwords as secrets.
- **A machine that reaches the test environment** and nothing else. It never runs jobs from pull requests. On this machine, an administrator runs `npx playwright install-deps chromium` once.
- **The time:** `concurrency` only stops two runs of the same repository. If other teams use the environment, agree on a time with them.

## The same in Azure Pipelines

| GitHub | Azure |
|---|---|
| `schedule` | `schedules`, with `always: true`. Without it, nothing runs on a night after a day without changes. |
| `workflow_call` | A stage with `dependsOn` in the pipeline that deploys |
| `secrets.NAME` | A secret variable. Scripts don't get it by themselves, so pass it on in `env:`. |
| `echo "NAME=value" >> "$GITHUB_ENV"` | `echo "##vso[task.setvariable variable=NAME]value"` |
| `$RUNNER_TEMP` | `$AGENT_TEMPDIRECTORY` |
| A script stops at the first failed line | Only with `set -e` as the first line |
