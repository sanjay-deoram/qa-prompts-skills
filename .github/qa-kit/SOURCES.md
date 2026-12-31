# Where the guidance comes from

The maker of a tool knows it best, so the maker's skill leads. The kit includes exact copies of these 16 skills in `.agents/providers`. Each link shows the version that was copied.

Copilot doesn't see them as skills of their own, because their descriptions would then cost credits with every step of every chat. Instead, each `/qa-` skill names the one or two chapters that it needs, and Copilot opens only those.

| Skill | By | Leads for | Used by |
|---|---|---|---|
| [`playwright-cli`](https://github.com/microsoft/playwright-cli/tree/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/skills/playwright-cli) | Microsoft | Trying out pages, and reading the live page for a test | `/qa-explore`, `/qa-browser`, `/qa-triage` |
| [`playwright-trace`](https://github.com/microsoft/playwright/tree/4222ebe7f99e30789ee65f29b14ac9f29f7ff9bd/packages/playwright-core/src/tools/skills/playwright-trace) | Microsoft | Reading traces of failed tests | `/qa-triage` |
| [`playwright-component-testing`](https://github.com/microsoft/playwright/tree/4222ebe7f99e30789ee65f29b14ac9f29f7ff9bd/packages/playwright-core/src/tools/skills/playwright-component-testing) | Microsoft | React and Vue component tests in a real browser | `/qa-bootstrap`, `/qa-component` |
| [`playwright-best-practices`](https://github.com/currents-dev/playwright-best-practices-skill/tree/0b75b5835a87de1fdd202ba965f3bc5a27738fdf/playwright-best-practices) | Currents | API tests with Playwright, and the structure of larger suites: fixtures, sign-in, mocks, tags, accessibility, CI | `/qa-bootstrap`, `/qa-regression`, `/qa-component`, `/qa-mock`, `/qa-api`, `/qa-browser`, `/qa-smoke`, `/qa-load`, `/qa-fixtures`, `/qa-triage`, `/qa-ci` |
| [`angular-developer`](https://github.com/angular/skills/tree/fc1b99ac5fff78c7d6bf1e788bf008e62cdf3eac/angular-developer) | Angular team at Google | Angular component, form and route tests | `/qa-bootstrap`, `/qa-component`, `/qa-mock` |
| [`vitest`](https://github.com/antfu/skills/tree/ede3e3c9619ba541bad4dd722d5d00cb492e8dff/skills/vitest) | Anthony Fu | Unit tests and mocks in TypeScript | `/qa-bootstrap`, `/qa-unit`, `/qa-mock`, `/qa-fixtures` |
| [`test-authoring`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-authoring) | Microsoft, .NET team | Writing C# tests and test projects | `/qa-bootstrap`, `/qa-unit`, `/qa-api` |
| [`dotnet-test-runner`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/dotnet-test-runner) | Microsoft, .NET team | Running and filtering .NET tests | `/qa-audit`, `/qa-unit`, `/qa-api`, `/qa-triage`, `/qa-ci` |
| [`dotnet-testability`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/dotnet-testability) | Microsoft, .NET team | C# code that can't be tested as it is | `/qa-unit`, `/qa-mock` |
| [`csharp-xunit`](https://github.com/github/awesome-copilot/tree/ea868734db309b254d2aad21a2e6bc04b71f2304/skills/csharp-xunit) | Awesome Copilot, GitHub's community collection | Common xUnit patterns | `/qa-unit`, `/qa-fixtures` |
| [`testcontainers-dotnet`](https://github.com/testcontainers/claude-skills/tree/5263fe47160c3ef187b93de4b21d2d7380bce12e/plugins/testcontainers/skills/testcontainers-dotnet) | Testcontainers | Real databases, queues and caches in containers for C# tests | `/qa-bootstrap`, `/qa-api` |
| [`run-stryker`](https://github.com/stryker-mutator/stryker-net/tree/5792522730e7028452cebce80dbfa9ef23d08b61/.github/skills/run-stryker) | Stryker team | Mutation tests for C# | `/qa-mutation` |
| [`k6`](https://github.com/grafana/skills/tree/dabe5c7b560e7db1067efd0e9a62be3204cd18e8/skills/grafana-k6/k6) | Grafana Labs | Load tests | `/qa-load` |
| [`tdd`](https://github.com/mattpocock/skills/tree/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/tdd) | Matt Pocock | Working test-first, and what to replace with a mock | `/qa-mock`, `/qa-tdd` |
| [`test-review`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-review) | Microsoft, .NET team | Reviewing tests in any language | `/qa-review`, `/qa-triage` |
| [`test-evidence`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-evidence) | Microsoft, .NET team | Proving that a test catches a defect | `/qa-regression`, `/qa-tdd`, `/qa-review` |

Where no skill covers a topic, the kit follows the official documentation: [Playwright](https://playwright.dev/docs/best-practices), [Angular](https://angular.dev/guide/testing), [Vitest](https://vitest.dev/guide/), [xUnit](https://xunit.net/), [ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests), [EF Core](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy), [Testcontainers](https://dotnet.testcontainers.org/api/best_practices/), [Stryker](https://stryker-mutator.io/docs/), [k6](https://grafana.com/docs/k6/latest/), [GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use) and [Azure Pipelines](https://learn.microsoft.com/en-us/azure/devops/pipelines/). For credits it follows [GitHub](https://docs.github.com/en/copilot/tutorials/optimize-ai-usage) and [VS Code](https://code.visualstudio.com/docs/agents/guides/optimize-usage). The techniques for finding test cases are the standard ones of the [ISTQB Foundation Level](https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/).

## If two sources disagree

1. The user's request and the repository's own policy
2. The installed version's behaviour and its official documentation
3. The skill from the tool's own team: Microsoft, Angular, Testcontainers, Stryker, Grafana
4. Community skills: Currents, Anthony Fu, Matt Pocock, Awesome Copilot

## Where the kit deviates from a source

Each of these was a decision. The skill that is affected says the same.

| The source says | The kit says | Why |
|---|---|---|
| `playwright-cli`: build a test by trying every step on the live page | Write it from the code of the page, and open the live page only if that isn't enough | Every look at the page adds its structure to the chat, and each further step pays for it again. |
| `playwright-cli`: use `resume` to get past the paused seed test | Use `pause-at` or `step-over` | In Playwright 1.66 `resume` runs the test to its end and closes the browser. |
| `playwright-cli`: change the plan if the page behaves differently | Only for wording and missing details | The page may be wrong. An agreed result stays, and the difference is reported as a possible bug. |
| `playwright-cli`: mark a confirmed bug with `test.fixme` | `test.fail` | The test keeps running and turns red as soon as the bug is fixed. |
| `playwright-best-practices`: some chapters wait with `networkidle` or a fixed time | Never | Microsoft rules both out. |
| `playwright-best-practices`: `trace: 'on-first-retry'` | `trace: 'retain-on-failure'` | For a flaky test, the first setting records only the attempt that passed. |
| `playwright-best-practices`: never mock your own API | Only for answers that are hard to cause, such as a lost connection | Error handling needs a test too. An API test has to prove that the server really gives that answer. |
| `playwright-best-practices`: component tests with `@playwright/experimental-ct-react` | `playwright-component-testing` | Microsoft removed those packages in Playwright 1.63. |
| `test-authoring`: use it for every language | It leads for C# only | The other tools have skills of their own. |
| `test-authoring`: if a test of existing code fails, correct the assertion | Only if the requirement was misread | The test may have found a bug. |
| `csharp-xunit`: one test project for each project | Two for each application, one for unit tests and one for integration tests | Unit tests stay fast, and only one project needs a database. A structure that exists already stays. |
| `testcontainers-dotnet`: one container for each test class | One for the whole run, and every test creates its own data | Starting a database takes seconds each time. |
| `run-stryker`: also print the result as text | Only the JSON report, and a script prints the faults that no test noticed | The text is long, and most of it is about faults that were caught. |
| `csharp-xunit`: add a fluent assertion library, and packages for xUnit v2 | No new package without approval | FluentAssertions 8 and later needs a paid licence for commercial use, and many projects are on xUnit v3. |
| `vitest`: describes version 5 | Check the installed version first | Many projects are on version 3 or 4. |
| `tdd`: don't check the database | Allowed for something that must not be stored | A direct read is the stronger proof there. |
| `k6`: no request tags unless the user asks | Name each request that has a goal | An average of all requests hides the slow one. |
| `k6`: look things up with `k6 x docs` | Use the documentation on the web, or ask first | The command downloads another program. |

## Left out on purpose

| | Reason |
|---|---|
| [Playwright's Test Agents](https://playwright.dev/docs/test-agents) | They belong to the Playwright version in each project, so they can't be shipped here. They also work through an MCP server, which [needs more tokens](https://github.com/microsoft/playwright-cli#playwright-cli-vs-playwright-mcp) than Microsoft's CLI. `/qa-browser` says what to watch for if your team uses them. |
| The agents in Microsoft's [`dotnet-test` plugin](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test) | They can also change application code. The skills work without them. |
| Grafana's [other k6 skills](https://github.com/grafana/skills/tree/dabe5c7b560e7db1067efd0e9a62be3204cd18e8/skills/grafana-k6) | Most of them are for Grafana Cloud or for testing a whole website. `k6` alone covers the usual load tests. |
| Prompt files (`.prompt.md`) | [VS Code advises skills instead](https://code.visualstudio.com/docs/agent-customization/prompt-files). Prompt files run only in its older chat mode, which will be removed by February 2027. |

## Keep the copies exact

Don't edit anything in `.agents/providers`, and exclude it from formatters. You don't need `playwright-cli install --skills` either: it would add a second copy, and its description to every chat. In the kit's own repository, a test compares every file with the published version, and `CONTRIBUTING.md` explains how to update a skill.
