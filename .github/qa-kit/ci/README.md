# CI integration guide

These examples are inert and intentionally incomplete. They have no deployment steps. Keep them here until the project owners approve runner, version, environment, data and commands. The two YAML files assume GitHub Actions, Linux, Bash, Python 3 and a reviewed checkout revision. Use /qa-ci to adapt. Never rename and enable unreviewed files.

## Pull requests

1. Populate the reviewed project profile. Choose exact .NET SDK and Node versions from the repo, clean locked restores, approved browser binaries and disposable databases. Never run PR code with secrets, shared QA connectivity, privileged runners or persistent caches that can poison a trusted run. Validate merge queue requirements. Retain existing quality checks.
2. Create a reviewed adapter at `.github/qa-adapters/run-local.sh`. Accept a closed list of lane names and an absolute fresh report path. Fail on unknown input, command errors, failed readiness, build or teardown. Never evaluate a user-provided command string. For each project, framework or browser add its own matrix entry and policy. Do not combine results by overwriting a file.
3. Use one independent manifest per lane in `.github/qa-adapters/<lane>.json`. For example `{"minimum": 3, "required": ["DRAFT_UI_01"]}` requires at least three test cases, including exactly one name containing the complete ID. Assign unique IDs per required test, including distinct parameterized rows or a single dedicated Fact for a sentinel. Put the ID in the leaf title or TRX test name, with space, dot or punctuation boundaries. Ensure titles are stable with your reporter. Example manifest numbers are illustrative.
4. Require a clean runner exit **and** the report check. Block focused tests with framework configuration or linting. Protect workflows, adapters, manifests, test configuration and checker through code ownership and branch protections. A PR can modify test code or forge reports. This helper checks completeness and cannot authenticate evidence. Use independently governed checks and store required review evidence per policy. Make mandatory checks required only after observing actual job names and negative rehearsals.

### Command patterns to adapt inside a lane

Run in the correct working directory after locked installation. Confirm flags with the installed builder and test runner. Use an independent local app for browser checks. Setup must fail on an unready service. Keep auth state, traffic and traces out of routine output.

- Angular CLI with a compatible Vitest builder can emit JUnit. Configure the target's `reporters` tuple with an output file, or the supported report output flag. For example run `./node_modules/.bin/ng test portal --watch=false --reporters=junit --output-file="$report"` if supported. Some versions print only to console by default. Verify a fresh XML file and move it to the adapter report path. Do not collect console output containing unrelated logs.
- xUnit on VSTest, single project and target after restore, for example `dotnet test tests/Domain.Tests/Domain.Tests.csproj --no-restore --configuration Release --results-directory "$(dirname "$report")" --logger "trx;LogFileName=$(basename "$report")"`. Use the integration project in its own lane. Native MTP uses platform-specific options and requires TRX support. Confirm with the installed project, do not pass VSTest flags blindly.
- Local browser example with the locked package and an isolated, reviewed config, `PLAYWRIGHT_JSON_OUTPUT_FILE="$report" ./node_modules/.bin/playwright test -c playwright.local.config.ts --project=chromium --grep @smoke --forbid-only --retries=0 --reporter=json`. No shared QA credentials. Split browsers and shards into separate manifests. Require every shard.
- Example driver for a single verified branch of the local adapter follows. Implement all lanes before activating. Keep a failure exit on missing branches.

```bash
set -euo pipefail
lane="${1:?lane}"; report="${2:?absolute fresh report path}"
[[ "$report" = /* && ! -e "$report" ]]
case "$lane" in
  unit)
    dotnet test tests/Domain.Tests/Domain.Tests.csproj --no-restore \
      --configuration Release --results-directory "$(dirname "$report")" \
      --logger "trx;LogFileName=$(basename "$report")"
    ;;
  *) echo "Unconfigured lane" >&2; exit 2 ;;
esac
test -s "$report"
```

## Already deployed dedicated QA

The example uses weekday 06:17 UTC and manual starts on the default branch. Confirm the run window, protected default branch, allowed refs, human approval, existing environment, isolated runner group and network restrictions outside the workflow. A YAML condition alone cannot secure a runner or an environment. Same-repository concurrency is insufficient for multiple repos. No PR jobs on QA runners. This template sets `deployment: false` to avoid a deployment object. Verify platform support. GitHub custom deployment protection rules are incompatible with this option. If your organization requires those controls, leave the template disabled and obtain a compliant runner design.

The trusted workflow must supply its own pre-reviewed adapters in `.github/qa-adapters`. Each accepts a new temporary run directory. Fail closed if any control is missing.

| Adapter | Required behaviour |
|---|---|
| preflight.sh | Read-only. Require approved QA host and independent environment marker, expected UI and API build IDs from trusted inventory, test tenant, allowed redirects and sandboxed external effects. Validate evidence without printing secrets. |
| acquire.sh | Obtain an exclusive cross-repo lease and least-privilege synthetic accounts. Record enough ownership metadata for partial setup recovery before provisioning. |
| confirm-build.sh | Compare actual UI and API identities to expected values. Verify the lease is valid. Enforce no build change during the run. A mismatch blocks attribution to that build. |
| run-real.sh | Second argument is a fresh JSON path. Use a dedicated real-backend Playwright config, no mocks on the business flow. Check target identity at the point of use, restrict egress, run all mandatory cases once with retries disabled, and generate a fresh report. |
| release.sh | Idempotent cleanup by proven ownership even after partial acquisition. Refuse to clean a mismatched environment. Verify cleanup, fail on leaks and release the lease. |
| qa.json | Independently reviewed manifest for this target and browser. |

Handle hard termination with lease expiration, an independent janitor and an alert. A shell trap alone cannot handle loss of the runner. Add sanitized, access-limited evidence handling for success and failure. Never upload raw reports, screenshots, cookies, credentials, traces or storage state by default. Capture test commit and actual build IDs separately. The scheduled run says nothing about an undeployed PR.

## Checker limits and acceptance

Run `python3 -B test_check_report.py` here. The checker accepts one ordinary Vitest JUnit, flat TRX or Playwright JSON report under 32 MiB per invocation. It rejects missing IDs, low counts and reported nonpasses. It assumes valid standard reporter semantics and cannot detect every truncated, forged or retry-flattened report. Disable framework retries and validate formats with actual runner samples. For nonstandard reports build and independently review an adapter. Use fresh paths plus isolated jobs with bounded memory and time.

Rehearse a bad assertion, no tests selected, a missing project or shard, a disabled required case, a failing setup, a failed cleanup and a stale build with synthetic inputs before enabling required checks. Review commands and first-attempt counts independently. Validate workflows with your approved Actions linter and a nonprivileged sandbox. No automated release decision.
