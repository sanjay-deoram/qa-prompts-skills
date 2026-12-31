# Example: the first pipeline

```text
/qa-ci Our tests only run on our own computers. Run them for every pull request.
Show me the plan first.
```

## The plan

The script found all four kinds of tests:

```text
Found: tests/Drafts.UnitTests, tests/Drafts.IntegrationTests, web (Angular with Vitest), e2e (Playwright). dotnet test uses Microsoft.Testing.Platform.
Jobs: api, web, e2e after api and web

Files
  .github/workflows/qa-pr.yml
  .github/qa/unit.json
  .github/qa/integration.json
  .github/qa/web.json
  .github/qa/e2e.json
  .github/qa/lowest-coverage.json
  .github/qa/check_coverage.py
  .github/qa/check_report.py

Notes
  The lowest coverage is 0 for now. After the first run, write the printed numbers into .github/qa/lowest-coverage.json, so that the coverage can't fall.
  Someone with access has to make every job required: api, web, e2e. GitHub counts a skipped job as passed.
```

## After approval

The same command with `--apply` wrote the files. Each test command then ran once on this computer. The last lines of each job:

```text
api: All required cases passed. 6 passed, 0 skipped.
     All required cases passed. 11 passed, 0 skipped.
     api: 72.1% of 129 lines are covered. The lowest allowed is 0%. Raise it to 72.
web: All required cases passed. 9 passed, 0 skipped.
     web: 98.9% of 95 lines are covered. The lowest allowed is 0%. Raise it to 98.
e2e: All required cases passed. 7 passed, 0 skipped.
```

`.github/qa/lowest-coverage.json` now holds these numbers:

```json
{
  "api": 72,
  "web": 98
}
```

| Job | What a green job proves |
|---|---|
| `api` | The rules work, and the API saves, refuses and signs people in with a real PostgreSQL |
| `web` | The Angular application builds, and its pages show what they should |
| `e2e` | People can use the whole system in Chromium, and the API and the pages understand each other |

## Would it notice a mistake?

Each change was made, tried and undone:

| Change | Result |
|---|---|
| `InlineData(100, true)` became `InlineData(100, false)` | `Run the unit tests` ended with exit code 2 |
| `[Theory]` became `[Theory(Skip = "later")]` | `Blocked: 1 skipped or expected to fail, and the list allows 0.` |
| `DRAFT_RULE_01_` was removed from the name | `Blocked: required cases didn't run: DRAFT_RULE_01.` |
| The lowest coverage became 80 | `Blocked: api: 72.1% of 129 lines are covered. The lowest allowed is 80%. Test what this change adds.` |

**Not tried yet:** the workflow on GitHub itself. Push the branch and open a draft pull request.

**Someone with access has to:**

- make `api`, `web` and `e2e` required for `main`
- add code owners for `.github/workflows/` and `.github/qa/`

**Next step,** in a new chat, once a test environment exists: `/qa-ci Run the smoke tests after every deployment to our test environment. Show me the plan first.`
