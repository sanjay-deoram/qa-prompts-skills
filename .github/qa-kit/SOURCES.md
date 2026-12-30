# Sources and adoption decisions

Reviewed 29 December 2026. These are references, not runtime dependencies. The files in this kit are original task instructions. Do not install an entire public bundle into a critical repo without reviewing its scripts, requested tools, data handling, license, supported versions and pinned revision. Popularity does not measure defect detection.

## Skills and agents worth studying

| Reference | When to use it | Integration decision |
|---|---|---|
| [dotnet/skills dotnet-test](https://github.com/dotnet/skills/tree/main/plugins/dotnet-test) | Project scaffolding, test gap analysis, assertion quality, discovery and filters | First backend reference. Use the specific procedure that matches your runner and need. |
| [GitHub Awesome Copilot csharp-xunit](https://github.com/github/awesome-copilot/blob/main/skills/csharp-xunit/SKILL.md) | Fact, Theory and data-driven tests | Good compact starting point. Apply the repo's supported framework version. |
| [Testcontainers skills](https://github.com/testcontainers/claude-skills) | Provider-real dependencies in approved disposable environments | Optional design reference, not an instruction to enable Docker on a privileged runner. |
| [Angular developer skill](https://github.com/angular/skills/tree/main/angular-developer) | TestBed, signals, router, component and HTTP guidance | Preferred Angular source. Check the installed major before using modern patterns. |
| [Playwright agents](https://playwright.dev/docs/test-agents) and [CLI](https://playwright.dev/agent-cli/skills) | Planning and controlled local exploration | Optional. No remote browser control or autonomous healing included. |
| [Currents best practices](https://github.com/currents-dev/playwright-best-practices-skill) | Fixture and suite design | Community reference. Check advice against pinned Playwright and local policy. |

## Primary documentation

- [VS Code skills](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference), [custom agents](https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference), [prompt file compatibility](https://code.visualstudio.com/docs/agent-customization/prompt-files), [GitHub agent tools](https://docs.github.com/en/copilot/reference/custom-agents-configuration)
- [Angular testing](https://angular.dev/guide/testing), [migration](https://angular.dev/guide/testing/migrating-to-vitest), [HTTP](https://angular.dev/guide/http/testing), [CLI options](https://angular.dev/cli/test)
- [xUnit fixture lifetimes](https://xunit.net/docs/shared-context.html), [parallelism](https://xunit.net/docs/running-tests-in-parallel), [dotnet test](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test), [MTP migration](https://learn.microsoft.com/en-us/dotnet/core/testing/migrating-vstest-microsoft-testing-platform)
- [ASP.NET Core integration](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests), [EF testing strategies](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy), [Testcontainers practices](https://dotnet.testcontainers.org/api/best_practices/)
- [Playwright practices](https://playwright.dev/docs/best-practices), [authentication](https://playwright.dev/docs/auth), [mocks](https://playwright.dev/docs/mock), [CLI](https://playwright.dev/docs/test-cli), [retries](https://playwright.dev/docs/test-retries)
- [Actions workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax), [environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments), [secure use](https://docs.github.com/en/actions/reference/security/secure-use)
