---
name: qa-audit
description: "Map what a repository tests today: test projects, how to run them, what CI really runs and the biggest gaps. Use when starting QA work in a repository, or when asked what is tested, what is missing or what to automate first."
argument-hint: "[repository or folder] [most important user journey]"
---
# Audit a repository's tests

Load `qa-rules` first. Read and search only.

## Steps

1. **List the tests of every kind:** unit, component, API, browser, smoke, regression and load, including nested projects. Look for Playwright, Vitest and Angular configs, .NET solutions, k6 scripts and test scripts. Skip build output, `node_modules`, `.agents` and this kit's own folder.
2. **Identify each test runner** from the lockfile and configuration. For .NET, follow `dotnet-test-runner` → `references/platform-detection.md`. The same xUnit project can run on VSTest or Microsoft.Testing.Platform, and the commands differ. For Angular, read the `test` target in `angular.json` or `project.json`.
3. **Compare with CI.** For each test project, find the job that runs it. Look for path filters, test filters, skipped tests, `continue-on-error` and jobs that nobody has made required.
4. **Trace one important journey** from the page, through the HTTP call and the server code, to storage. For each step, name the test that would fail if it broke, or write "none".
5. **Sample about five tests** around that journey and check them with `test-review` → `references/assertion-quality.md`.

## Watch for

- A test package in `package.json` doesn't mean there are tests, and a test project doesn't mean CI runs it.
- Test files outside the configured file pattern never run, and nothing warns you.
- A solution filter (`.slnf`) can leave out a test project.

## Return

1. A table: kind of tests, tool and version, command, CI job, required or not. Name the kinds that are missing.
2. The three biggest risks, each with the file that shows it and what users would notice
3. The first three things to do, smallest first, each with a prompt to paste
4. A filled-in [QA project facts file](assets/qa-project.instructions.md). Use only facts from the repository and write "unknown" for the rest. Ask the user to check it and save it in the project as `.github/instructions/qa-project.instructions.md`, where Copilot loads it for everyone.

See [an audit that finds tests nobody runs](references/example.md).

## Example

`/qa-audit Map the tests in this repository. The journey that matters most is saving a draft.`
