# Choosing a source for a QA task

Reviewed 29 December 2026 (Toronto). The GitHub links below pin the skill revisions inspected for this kit. Documentation links follow the publishers' live sites. The kit contains original QA workflows. The installer does not download, activate or redistribute upstream skills.

## How to use provider skills

1. Read the project's approved requirement for the expected outcome. Identify the installed framework, builder, runner, adapter and target from the repository. Follow local permissions and test policy throughout.
2. For the task below, **use the matching provider skill and its relevant reference** from the approved local path in [PROJECT.md](templates/PROJECT.md) or supplied context. Read only the sections needed. Use the provider's documentation for the installed version to resolve a difference. Community advice supplements those sources.
3. Say which source, revision or version and local evidence informed the choice. If a source is unavailable, say so. Work from verified local interfaces and the guidance here, mark version-sensitive steps provisional and request the missing excerpt if it affects correctness. Never claim to have loaded a skill from a link.
4. Use the selected QA role's narrower permissions. A skill's suggested downloads, tool permissions, production edits or remote operations require separate authorization. No automatic installs, chained agents or command execution from source material.

### Provider guidance

| Task | Primary source | How the kit applies it |
|---|---|---|
| Agent discovery and prompts | VS Code [skills](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference), [agents](https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference), [prompt compatibility](https://code.visualstudio.com/docs/agent-customization/prompt-files), [GitHub tool aliases](https://docs.github.com/en/copilot/reference/custom-agents-configuration) | Select the role manually, then invoke a skill. Check the effective tool list in the actual session. |
| Angular UI, services and router | Angular [angular-developer](https://github.com/angular/skills/blob/fc1b99ac5fff78c7d6bf1e788bf008e62cdf3eac/angular-developer/SKILL.md), especially `references/testing-fundamentals.md`, `component-harnesses.md` and `router-testing.md` | For /qa-angular and /qa-http follow the local builder and [testing](https://angular.dev/guide/testing), [HTTP](https://angular.dev/guide/http/testing) and [CLI](https://angular.dev/cli/test) docs. Treat [runner migration](https://angular.dev/guide/testing/migrating-to-vitest) separately. |
| Vitest | Vitest [test API](https://vitest.dev/api/test), [mocking](https://vitest.dev/guide/mocking), [vi](https://vitest.dev/api/vi), [CLI](https://vitest.dev/guide/cli) and [reporters](https://vitest.dev/guide/reporters) | /qa-vitest checks isolation, clocks, mock lifecycle and async assertions. Preserve Angular's build pipeline when it owns the target. |
| Explore a local page | Microsoft [playwright-cli](https://github.com/microsoft/playwright-cli/blob/030f1f2d2e9462631507ec8a4957d79d5f9ae5c5/skills/playwright-cli/SKILL.md) and [skill setup](https://playwright.dev/agent-cli/skills) | /qa-explore uses a new, disposable CLI session. Observations guide durable locators and leave no authenticated state for reuse. |
| Automate a journey | Playwright [Test Agents](https://playwright.dev/docs/test-agents), [practices](https://playwright.dev/docs/best-practices), [fixtures](https://playwright.dev/docs/test-fixtures), [auth](https://playwright.dev/docs/auth), [routing](https://playwright.dev/docs/mock), [runner](https://playwright.dev/docs/test-cli) and [retries](https://playwright.dev/docs/test-retries) | Plan with /qa-plan, write repeatable Playwright Test specs with /qa-browser and investigate with /qa-triage. The official planner, generator and healer are separate tools. Review generated files and each proposed fix. No autonomous skips. |
| .NET authoring and execution | Microsoft's [dotnet-test plugin](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test) | Use [test-authoring](https://github.com/dotnet/skills/blob/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-authoring/SKILL.md) for /qa-bootstrap, /qa-xunit and /qa-api, [dotnet-test-runner](https://github.com/dotnet/skills/blob/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/dotnet-test-runner/SKILL.md) for discovery and filters, and [dotnet-testability](https://github.com/dotnet/skills/blob/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/dotnet-testability/SKILL.md) only to diagnose missing test seams. Confirm [dotnet test](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test) mode and [MTP compatibility](https://learn.microsoft.com/en-us/dotnet/core/testing/migrating-vstest-microsoft-testing-platform). |
| Review and regression evidence | .NET plugin [test-review](https://github.com/dotnet/skills/blob/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-review/SKILL.md) and [test-evidence](https://github.com/dotnet/skills/blob/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-evidence/SKILL.md) | Use static review for /qa-review. For a particular change, /qa-regression and /qa-tdd bind the detection claim to revisions and a discriminating assertion. Distinguish prediction from observed failure. |
| Host, database and fixtures | xUnit [context](https://xunit.net/docs/shared-context.html) and [parallelism](https://xunit.net/docs/running-tests-in-parallel), [ASP.NET Core integration](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests), [EF Core](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy), [Testcontainers](https://dotnet.testcontainers.org/api/best_practices/) | /qa-api, /qa-contract and /qa-fixtures state what the chosen host, transport and provider can prove. |
| CI and environments | GitHub Actions [syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax), [events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) and [secure use](https://docs.github.com/en/actions/reference/security/secure-use) | /qa-audit, /qa-ci and /qa-environment distinguish untrusted PRs from a protected run against a known build. |

### Complementary skills

| Reviewed skill | Adopt | Check before use |
|---|---|---|
| Currents [playwright-best-practices](https://github.com/currents-dev/playwright-best-practices-skill/blob/0b75b5835a87de1fdd202ba965f3bc5a27738fdf/playwright-best-practices/SKILL.md) | Look up the relevant locator, assertion, fixture, authentication or parallelism chapter. | Validate runner settings against Playwright and the team's isolation requirements. |
| Anthony Fu [vitest](https://github.com/antfu/skills/blob/ede3e3c9619ba541bad4dd722d5d00cb492e8dff/skills/vitest/SKILL.md) | Use the topic index for mocking, timers, filtering and reporting. | This snapshot was generated against 5.1.0-beta.1. Check every option against the installed release. |
| GitHub Awesome Copilot [csharp-xunit](https://github.com/github/awesome-copilot/blob/ea868734db309b254d2aad21a2e6bc04b71f2304/skills/csharp-xunit/SKILL.md) | Use focused Facts and data-driven Theories. | Check the xUnit major and test platform before adopting package or fixture examples. |
| Matt Pocock [tdd](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/tdd/SKILL.md) | Agree on a public boundary and prove one behaviour per cycle. | /qa-tdd hands production changes to the product developer. A separate persistence test can own storage as its explicit boundary. |

## Make an upstream skill available

A maintainer opens the pinned Microsoft CLI skill, reviews its references and permissions, and makes the approved Markdown available in the team's internal reference library. In the project profile record the commit, accessible path, installed CLI version and owner. Attach that approved skill and the local fixture description to the `qa-browser` session. Ask for `/qa-explore` and check that the response names the source it actually read. A team can also use an approved installed skill. Verify its identity in the active harness before relying on it.

To inspect a specific skill in an **existing approved local checkout**, a maintainer can use Git without running a package installer. This example prints the reviewed Microsoft skill. Use the linked files from the same commit when reading its additional references.

```sh
git -C /path/to/playwright-cli show 030f1f2d2e9462631507ec8a4957d79d5f9ae5c5:skills/playwright-cli/SKILL.md
```

For example, provide the approved Markdown and fixture context alongside this request.

```text
/qa-explore Use the attached Microsoft playwright-cli skill and the supplied local fixture record. Identify the installed CLI version and compare the supported commands with the approved skill. Plan a read-only inspection of the Save button. Do not open the browser yet. Report gaps and the source used.
```

On a version change, compare the pinned revision with the new candidate, review licenses, references, scripts and generated configuration, and run the affected [pilot scenarios](PILOT.md). Record the version, decision, owner and date. Keep prior revisions available for rollback. The isolation rules, risk priorities, mandatory IDs and first-attempt gate are **kit defaults** subject to local review.
