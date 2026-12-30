# Where the guidance comes from

The maker of a tool knows it best, so the maker's skill leads. The kit includes exact copies of these skills in `.agents/skills`. Each link shows the version that was copied.

| Skill | By | Leads for | Used by |
|---|---|---|---|
| [`playwright-cli`](https://github.com/microsoft/playwright-cli/tree/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/skills/playwright-cli) | Microsoft | Exploring pages, and planning, generating and repairing Playwright tests | `/qa-explore`, `/qa-browser`, `/qa-plan`, `/qa-bootstrap`, `/qa-triage` |
| [`playwright-trace`](https://github.com/microsoft/playwright/tree/4222ebe7f99e30789ee65f29b14ac9f29f7ff9bd/packages/playwright-core/src/tools/skills/playwright-trace) | Microsoft | Reading traces of failed tests | `/qa-triage` |
| [`playwright-best-practices`](https://github.com/currents-dev/playwright-best-practices-skill/tree/0b75b5835a87de1fdd202ba965f3bc5a27738fdf/playwright-best-practices) | Currents | API tests with Playwright, and the structure of larger suites: fixtures, sign-in, several users, accessibility, CI | `/qa-browser`, `/qa-api`, `/qa-fixtures`, `/qa-triage`, `/qa-review`, `/qa-ci`, `/qa-bootstrap` |
| [`test-authoring`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-authoring) | Microsoft, .NET team | Writing C# tests and test projects | `/qa-api`, `/qa-bootstrap` |
| [`dotnet-test-runner`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/dotnet-test-runner) | Microsoft, .NET team | Running and filtering .NET tests | `/qa-api`, `/qa-audit`, `/qa-triage`, `/qa-ci` |
| [`csharp-xunit`](https://github.com/github/awesome-copilot/tree/ea868734db309b254d2aad21a2e6bc04b71f2304/skills/csharp-xunit) | Awesome Copilot, GitHub's community collection | Common xUnit patterns | `/qa-api`, `/qa-fixtures` |
| [`test-review`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-review) | Microsoft, .NET team | Reviewing tests in any language | `/qa-review`, `/qa-audit`, `/qa-triage` |
| [`test-evidence`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-evidence) | Microsoft, .NET team | Proving that a test catches a defect | `/qa-regression`, `/qa-review` |

Where no skill covers a topic, the kit follows the official documentation: [Playwright](https://playwright.dev/docs/best-practices), [xUnit](https://xunit.net/), [ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests), [Testcontainers](https://dotnet.testcontainers.org/api/best_practices/) and [GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use).

## If two sources disagree

1. The user's request and the repository's own policy
2. The installed version's behaviour and its official documentation
3. The skill from the tool's own team
4. Community skills

## Where the kit deviates from a source

Each of these was a decision. The skill that is affected says the same.

| The source says | The kit says | Why |
|---|---|---|
| `playwright-cli`: use `resume` to get past the paused seed test | Use `pause-at` or `step-over` | In Playwright 1.66 `resume` runs the test to its end and closes the browser. |
| `playwright-cli`: change the plan if the page behaves differently | Only for wording and missing details | The page may be wrong. An agreed result stays, and the difference is reported as a possible bug. |
| `playwright-best-practices`: some chapters wait with `networkidle` or a fixed time | Never | Microsoft rules both out. |
| `playwright-best-practices`: `trace: 'on-first-retry'` | `trace: 'retain-on-failure'` | For a flaky test, the first setting records only the attempt that passed. |
| `test-authoring`: use it for every language | It leads for C# only | Playwright has its own skills. |
| `csharp-xunit`: add a fluent assertion library, and packages for xUnit v2 | No new package without approval | FluentAssertions 8 and later needs a paid licence for commercial use, and many projects are on xUnit v3. |

## Left out on purpose

| | Reason |
|---|---|
| Skills for developers: [Angular](https://github.com/angular/skills), [Vitest](https://github.com/antfu/skills), [test-driven development](https://github.com/mattpocock/skills) and Microsoft's `dotnet-testability` | They are for building the application and its unit tests. This kit is for QA automation engineers. |
| [Playwright's Test Agents](https://playwright.dev/docs/test-agents) | They belong to the Playwright version in each project, so they can't be shipped here. `/qa-browser` uses the same files and explains how to add them. |
| The agents in Microsoft's [`dotnet-test` plugin](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test) | They can also change application code. The skills work without them. |
| Prompt files (`.prompt.md`) | [VS Code advises skills instead](https://code.visualstudio.com/docs/agent-customization/prompt-files). Prompt files run only in its older chat mode, which will be removed by February 2027. |

## Keep the copies exact

Don't edit anything in `.agents/skills`, and exclude it from formatters. Don't run `playwright-cli install --skills` in this repository either, because it writes to the same folder. In the kit's own repository, a test compares every file with the published version, and `CONTRIBUTING.md` explains how to update a skill.
