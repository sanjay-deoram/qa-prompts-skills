# Example: a green check that proves nothing

```text
/qa-ci Review our pull request workflow.
Could it be green without running the Playwright tests? Suggest the smallest fix.
```

`.github/workflows/pr.yml`:

```yaml
 1  name: PR
 2  on:
 3    pull_request:
 4      paths: ['web/**']
 5  jobs:
 6    e2e:
 7      runs-on: ubuntu-latest
 8      steps:
 9        - uses: actions/checkout@v7
10        - uses: actions/setup-node@v7
11        - run: npm ci
12        - run: npx playwright install --with-deps chromium
13        - run: npx playwright test --grep @critical --pass-with-no-tests
14          continue-on-error: true
```

`playwright.config.ts` has `retries: 2` and nothing about flaky tests.

## Findings

Yes. Findings 1 to 4 each make it green by mistake. The most serious comes first.

| | Where | What happens | Smallest fix |
|---|---|---|---|
| 1 | Line 14 | The job is green even if every test fails. | Remove `continue-on-error` |
| 2 | Line 13 | If somebody renames the tag `@critical`, no test runs and the job is green. | Remove `--pass-with-no-tests` |
| 3 | `playwright.config.ts` | A test that fails twice and then passes counts as a pass. | `failOnFlakyTests: !!process.env.CI` |
| 4 | Line 13 | If somebody deletes or skips one critical test, the others still pass. | The [report check](../scripts/check_report.py) with the required cases |
| 5 | Line 4 | A change to the API doesn't start this workflow at all. GitHub advises against path filters on required checks. | Remove `paths` |

Also: the actions use tags instead of commits, there is no time limit, and `permissions` isn't set.

## The fix

```diff
 on:
   pull_request:
-    paths: ['web/**']
+permissions:
+  contents: read
 jobs:
   e2e:
     runs-on: ubuntu-latest
+    timeout-minutes: 20
     steps:
-      - uses: actions/checkout@v7
-      - uses: actions/setup-node@v7
+      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
+        with:
+          persist-credentials: false
+      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
       - run: npm ci
       - run: npx playwright install --with-deps chromium
-      - run: npx playwright test --grep @critical --pass-with-no-tests
-        continue-on-error: true
+      - run: npx playwright test --grep @critical
+        env:
+          PLAYWRIGHT_JSON_OUTPUT_FILE: ${{ runner.temp }}/playwright.json
+      - run: python3 .github/qa/check_report.py playwright "$RUNNER_TEMP/playwright.json" .github/qa/playwright.json
```

`playwright.config.ts` also needs the JSON reporter and `failOnFlakyTests: !!process.env.CI`.

`.github/qa/playwright.json`:

```json
{ "required": ["DRAFT_E2E_01", "DRAFT_E2E_03"] }
```

## Before you make it required

Nobody has tried this workflow yet. Do these on a branch and note the results:

| Try | Expected |
|---|---|
| A wrong expected value in `DRAFT_E2E_01` | The test step fails |
| `--grep @nothing` | The test step fails with `No tests found` |
| `test.skip` in `DRAFT_E2E_03` | The report check fails |
| A test that fails only on its first attempt | The test step fails |

**Someone with access has to:** make `e2e` a required check, and add code owners for `.github/workflows/` and `.github/qa/`.
