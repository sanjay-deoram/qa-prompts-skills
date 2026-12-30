# QA Copilot Kit · Angular + .NET

One portable folder for GitHub Copilot Enterprise in VS Code. Includes six specialist agents, fifteen manually invoked skills, a prompt library, worked examples and inactive GitHub Actions templates. No dependencies are installed. No CD, background jobs, remote calls or active workflows are added by the installer.

## Bring it to a repo

1. Extract this folder **outside** the target repo. Review its contents and your organization’s policy. Start on a clean review branch. Keep the original extraction as your reusable master.
2. In a terminal inside this folder use an existing modern Node runtime. Supply the Git root containing `.git`, even if the UI and API are nested.

```powershell
node ./install.mjs "C:\work\YourRepo"
node ./install.mjs "C:\work\YourRepo" --apply
```

On macOS or Linux use the same commands with a path such as `"$HOME/work/YourRepo"`. The first previews additions. The second copies only kit files under `.github/agents`, `.github/skills` and `.github/qa-kit`. It checks for conflicts before writing and skips byte-identical files. No Git commands, downloads or changes to existing instructions. Filesystem failures can still leave a partial copy. Review changes before committing. If Node is unavailable, merge just those three directories, including the hidden `.github` parent. Never replace the whole GitHub folder.

3. Open the **repo root** in VS Code. Use your approved Copilot session and normal tool approvals. In Chat, open the agent picker and choose `qa-planner`. Start a fresh chat and type `/qa-audit` followed by the request below. Confirm read/search only in the tool picker. Verify actual tool permissions in your installed version. Customizations cannot override enterprise policies.
4. If skills or agents are missing, use **Chat: Open Customizations**, check workspace discovery, file locations, enabled organization policies and duplicate names. Reopen a fresh chat after copying. If slash commands remain unavailable, select a suitable permitted role and attach the corresponding SKILL.md and RULES.md with the prompt text. Keep read-only tasks in a restricted session. Do not bypass company restrictions.

## First 30 minutes

```text
/qa-audit Inspect this monorepo read-only. Find the Angular app, shared libraries, C# solution, test projects, runner versions, CI selection and data boundaries. Trace the most consequential user journey you can identify. Give paths, unknowns and the smallest first three PRs. Do not run any commands.
```

- Compare that response to the repository. Copy [PROJECT.md](.github/qa-kit/templates/PROJECT.md) to `.github/qa-kit/PROJECT.md` in the target repo, record reviewed non-secret facts and leave unknowns explicit. Keep this filled profile specific to its repo.
- Select a single high-risk rule with the domain owner. Try [the worked example](.github/qa-kit/examples/SCENARIO.md). Use [the role and prompt guide](.github/qa-kit/PROMPTS.md) for real tasks. Selecting a skill does not switch the active role. Choose the indicated agent first.
- Start with an isolated test that detects a known failure. Confirm discovery and a genuine red/green result. Add integration and a browser journey where needed. Only then adapt [CI](.github/qa-kit/ci/README.md). Use [operating rules](.github/qa-kit/RULES.md) and independent human review.

## Scope and maintenance

The included skills are original instructions informed by [these public sources](.github/qa-kit/SOURCES.md). They are explicit slash commands to minimize accidental activation. Copy-ready prompts live beside the skills. This kit targets the Copilot harness rather than depending on older Local-only prompt files. No model, cloud agent, plugin, third-party server or browser access is assumed.

After installation start at `.github/qa-kit/START.md`. Keep kit changes in a dedicated commit for rollback. Updates that conflict require a reviewed diff. To uninstall, revert the isolated kit commit after checking local changes and dependencies. Preserve project-owned evidence and tests. Re-evaluate after tooling upgrades. Example types and QA adapters require local implementation. The kit has not run against your applications or enterprise tenant and cannot certify a critical system.
