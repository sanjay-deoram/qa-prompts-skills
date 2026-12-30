# QA Copilot Kit for Angular and .NET

Use GitHub Copilot in VS Code to plan, write and independently review tests. Choose one of **6 roles**, then invoke one of **18 skills** with a concrete requirement. Start with the [prompt library](.github/qa-kit/PROMPTS.md) or follow [a two-editor conflict from UI to database](.github/qa-kit/examples/SCENARIO.md).

| I need to… | Choose | Try |
|---|---|---|
| Find gaps in a repo or plan a change | `qa-planner` | `/qa-audit`, `/qa-plan`, `/qa-regression` |
| Decide on interfaces, data or QA readiness | `qa-planner` | `/qa-contract`, `/qa-fixtures`, `/qa-environment` |
| Start a harness or reproduce a bug test-first | The role for that layer | `/qa-bootstrap`, `/qa-tdd` |
| Test TypeScript, Angular views and HTTP clients | `qa-angular` | [Vitest](.github/qa-kit/examples/VITEST.md), [Angular and HTTP](.github/qa-kit/examples/ANGULAR.md) |
| Test C# rules, authorization and persistence | `qa-dotnet` | [xUnit and ASP.NET Core](.github/qa-kit/examples/DOTNET.md) |
| Explore a UI or automate a browser journey | `qa-browser` | [Microsoft Playwright CLI and Playwright Test](.github/qa-kit/examples/PLAYWRIGHT.md) |
| Challenge a test or investigate a failure | `qa-reviewer` | `/qa-review`, `/qa-triage` |
| Design test checks and validate reports | `qa-ci` | [CI templates and report gate](.github/qa-kit/ci/README.md) |

## Install into a project

Keep this kit outside the target repository. Use a reviewed revision and start on a clean review branch in the target. From the kit directory, supply the existing Git root, including when applications are nested.

```sh
node ./install.mjs "$HOME/work/YourRepo"
node ./install.mjs "$HOME/work/YourRepo" --apply
```

In Windows PowerShell use a path such as `"C:\work\YourRepo"`. The first command previews the copy. Review the list before applying. Only kit files under `.github/agents`, `.github/skills` and `.github/qa-kit` are distributed. The installer skips identical files and stops before copying if the source is incomplete, contains unexpected files under `.github`, or conflicts with a target file. Filesystem failures during the copy can leave partial changes. Inspect the diff and keep the kit in its own commit.

The installer runs locally with Node and adds no dependencies, remote connections, active workflows or browser configuration. Without Node, merge just those three directories from a clean kit. Preserve existing project files. For upgrades, review conflicts against the previous kit revision. Check the [case ID naming convention](.github/qa-kit/ci/README.md#map-cases-to-the-manifest) before using the stricter report checker. To roll back, revert the isolated kit commit after checking for later changes and project-owned evidence.

## First request

Open the target root in VS Code, use the Copilot harness and select **qa-planner**. Check that only read and search tools are available. Send this in a fresh chat.

```text
/qa-audit Trace one critical journey from the UI to storage. Identify existing tests, configured runners and what CI actually selects. Cite paths, unknowns and the smallest first test. Do not run commands.
```

Verify the response against the repository. Follow [Start here](.github/qa-kit/START.md) to create a local project profile and select the next role. A slash command loads instructions into the current session. Always check the role and permissions.

## Provider guidance and rollout

The [source guide](.github/qa-kit/SOURCES.md) maps tasks to exact upstream skill revisions and official documentation. Use approved local copies or attachments for the installed stack. The kit adds QA-specific workflows and draws separately on community references. It does not install third-party skills or grant their permissions.

The [operating rules](.github/qa-kit/RULES.md) keep implementation scoped to tests, protect synthetic data and require honest evidence. Follow the [pilot checklist and validation record](.github/qa-kit/PILOT.md) before distributing to other teams. Your Copilot tenant, applications, protected runners and QA environment need their own validation.

## Verify the kit

From this checkout, run the offline checks with a supported modern Node release and Python 3.

```sh
node --test tests/kit.test.mjs
python3 -B .github/qa-kit/ci/test_check_report.py
```

These checks cover the distributed files, role and prompt mappings, local links, installer behaviour and report gate. They do not execute your applications or enable CI.
