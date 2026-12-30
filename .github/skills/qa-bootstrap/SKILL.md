---
name: qa-bootstrap
description: "Set up a first working test project where one is missing: Angular or Vitest unit tests, a .NET test project, or Playwright. Use when a repository has no tests of that kind, or when its tests exist but aren't found or run."
argument-hint: "[kind of tests] [application or project]"
---
# Set up a first test project

Role: `qa-angular`, `qa-dotnet` or `qa-browser`, depending on the kind of tests. Load `qa-rules` first.

## Follow the provider

| Missing | Reference |
|---|---|
| Angular unit tests | `angular-developer` → `references/testing-fundamentals.md` |
| Vitest outside Angular | `vitest` → `references/core-config.md` |
| .NET tests | `test-authoring` → `references/scaffold-dotnet-test-project.md` |
| Playwright | `playwright-cli` → `references/test-generation.md`, sections 1.1 and 1.2, then `playwright-best-practices` → `core/configuration.md` |
| Playwright started with `ng e2e` | `angular-developer` → `references/e2e-testing.md` |

## Steps

1. **Look for a setup that already works.** If there is one, use it and change nothing. If tests exist but aren't found, repair only the missing link, such as a project that isn't in the solution.
2. **Show the plan and wait for approval:** packages with their versions, files to create or change, and the commands.
3. **Add the smallest setup.** Use the project's package manager, its lockfile and its approved package source.
4. **Write one test for something the application really does.** `expect(true).toBe(true)` proves nothing.
5. **Prove that the test is connected.** Give it a wrong expected value and see it fail. Correct it and see it pass. Then run a filter that matches nothing, which must fail too.
6. **Run it with the command that CI will use,** from a clean install.

## Watch for

- Keep a working Karma or Jest setup. [Moving to Vitest](https://angular.dev/guide/testing/migrating-to-vitest) is a task of its own.
- `npm init playwright@latest` can also add example tests and a GitHub workflow. Leave out what the team doesn't want.
- With xUnit v3 4.x, `dotnet test` needs `"test": { "runner": "Microsoft.Testing.Platform" }` in `global.json`.
- Add `test-results/`, `playwright-report/`, `.playwright-cli/` and `.auth/` to `.gitignore`.

## Return

1. The files and packages you added
2. The command and its counts, and the message from the run that had to fail
3. The lines to add to the QA project facts
4. The next step, usually `/qa-ci`

See [a complete small Playwright setup](references/example.md).

## Example

`/qa-bootstrap This Angular workspace has no Playwright tests. Show me what you want to add, then wait for my approval.`
