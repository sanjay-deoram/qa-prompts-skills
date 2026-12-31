# Example: the first four kinds of tests

```text
/qa-bootstrap This repository has no tests. Set up unit, integration, component and browser tests.
Show me what you want to add, then wait for my approval.
```

The repository has an ASP.NET Core API on .NET 10 with PostgreSQL and an Angular application. It is `examples/drafts` in this kit's repository, with all tests taken out.

## The plan

Copilot runs `scaffold.mjs unit integration web e2e` and shows what it printed:

```text
Found: application Drafts, API src/Drafts.Api/Drafts.Api.csproj (net10.0), DraftsDb with postgres, Angular in web, 0 test projects

Commands
  dotnet new install xunit.v3.templates
  dotnet new xunit3 --output tests/Drafts.UnitTests --framework net10.0 --command-line mtp
  dotnet add tests/Drafts.UnitTests reference src/Drafts.Domain/Drafts.Domain.csproj
  dotnet add tests/Drafts.UnitTests package NSubstitute --version 6.2.0
  ...
  npm install --prefix e2e
  npm exec --prefix e2e -- playwright install chromium

Files
  tests/Directory.Build.props
  tests/BannedSymbols.txt
  tests/Drafts.IntegrationTests/Infrastructure/ApiFixture.cs
  ...
  e2e/playwright.config.ts
  e2e/tests/smoke.spec.ts

Notes
  global.json gets a new setting: Microsoft.Testing.Platform runs all .NET tests of this repository. Everyone needs the SDK of .NET 10 or newer for it.
  CHANGE: the tests have no value for these settings: Mail:Url, Accounts. If the start needs them, add made-up ones in ApiFixture.cs.
  Angular runs Vitest: npx ng test --watch=false

Nothing was changed. Run it again with --apply to do this.
```

## What Copilot adjusted

After the approval, the same command with `--apply` took 8 seconds, wrote 16 files and listed 8 lines to check. Four of them needed a change for this application:

| File | Change |
|---|---|
| `ApiFixture.cs` | `["Mail:Url"] = "http://mail.invalid/"`, because the start needs an address for the mail service |
| `playwright.config.ts` | The API starts with `--migrate` first, so that its database has tables |
| `accounts.ts` | The two roles of this application, `editor` and `reader` |
| `smoke.spec.ts` | The heading that people see after signing in is `New draft` |

## One test of each kind

| Kind | Test | Command | Result |
|---|---|---|---|
| Unit | `DRAFT_RULE_01`: only 1 to 100 is allowed | `dotnet test --project tests/Drafts.UnitTests` | 4 passed |
| Integration | `DRAFT_API_03`: a reader can look but not save | `dotnet test --project tests/Drafts.IntegrationTests` | 3 passed in 4 seconds, with the database |
| Component | `DRAFT_UI_03`: an invalid quantity shows a message | `npx ng test --watch=false` in `web` | 1 passed |
| Browser | `SMOKE_01`, `SMOKE_02`: the application answers, and an editor sees the first page | `npx playwright test` in `e2e` | 4 passed, with the two sign-ins |

## Prove that it works

Each fault was put in, seen and taken out again:

| Fault | What failed |
|---|---|
| `<= 100` changed to `< 100` | `DRAFT_RULE_01`, only for 100: `Expected: True`, `Actual: False` |
| The permission rule removed from the save | `DRAFT_API_03`, only for the reader: expected `Forbidden`, was `OK` |
| Save button no longer disabled for a wrong quantity | `DRAFT_UI_03`: `expected false to be true` |
| Another heading in the smoke test | `SMOKE_02`: `element(s) not found` |
| `--filter-method "*NOPE*"` | `Zero tests ran`, exit code 8 |
| `--grep NOPE` | `Error: No tests found`, exit code 1 |

**Next step,** in a new chat: `/qa-ci Run our unit, integration, component and browser tests for every pull request. Show me the plan first.`

A smaller setup with Playwright alone, for a project without .NET, is in `examples/draft-editor` in this kit's repository.
