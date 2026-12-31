---
name: qa-audit
description: "Map what a repository tests today: applications, test projects, what CI really runs, the riskiest code and the biggest gaps. Use when starting QA work in a repository, or when asked what is tested, what is missing or what to automate first."
argument-hint: "[repository or folder] [most important user journey]"
---
# Audit a repository's tests

Load `qa-rules` first, unless it is already loaded. Read and search only.

## Steps

1. **Run the scan:** `node <folder of this skill>/scripts/scan.mjs <repository>`. It takes about a second, also in a large repository, and lists the applications, endpoints, databases, tests, pipelines and risky files. Don't search for these yourself. If Node.js is missing, say so and collect the same facts with a few searches.
2. **Look up only what the scan can't tell:**
   - **What CI really runs.** Open the pipelines that the scan lists. Look for path filters, test filters, `continue-on-error`, a solution filter (`.slnf`) that leaves out a test project, and jobs that nobody has made required.
   - **How the tests start.** If the runner of a .NET project isn't clear, read `dotnet-test-runner` → `references/platform-detection.md`. For Angular, read the `test` target in `angular.json`.
3. **Trace the most important journey** from the page, through the HTTP call and the server code, to storage. For each step, name the test that would fail if it broke, or write "none". If the user didn't name a journey, suggest one from the endpoints and ask.
4. **If there are tests, read up to five** around that journey. For each one, name a fault that it wouldn't notice.

## Watch for

- A test package in `package.json` doesn't mean there are tests, and a test project doesn't mean CI runs it. Generated tests that only check that a component was created don't count either.
- Test files outside the configured file pattern never run, and nothing warns you.
- "A test names it" in the scan means only that a test file mentions the class. It says nothing about how well it is tested.
- A file with many decisions, changes and fixes is where the next bug is likely. Whether that bug would hurt anyone is a question for the user.

## Return

1. A table: kind of tests, tool and version, command, CI job, required or not. Name the kinds that are missing.
2. The three biggest risks, each with the file that shows it and what users would notice
3. The first three things to do, smallest first, each with a prompt to paste. If there are few or no tests, the first one is `/qa-strategy` in this same chat, because it needs these facts.
4. A filled-in [QA project facts file](assets/qa-project.instructions.md). Use only facts from the repository and write "unknown" for the rest. Ask the user to check it and save it in the project as `.github/instructions/qa-project.instructions.md`, where Copilot loads it for everyone. Every chat pays for it, so keep it short.

See [an audit that finds tests nobody runs](references/example.md).

## Example

`/qa-audit Map the tests in this repository. The journey that matters most is saving a draft.`
