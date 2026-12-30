---
name: qa-bootstrap
description: "Set up a first working test project where one is missing: unit and component tests with Vitest or Angular, unit and API tests in C#, or browser and API tests with Playwright. Use when a repository has no tests of that kind, or when its tests exist but aren't found or run."
argument-hint: "[kind of tests] [application or project]"
---
# Set up a first test project

Load `qa-rules` first.

## Follow the provider

| Missing | Reference |
|---|---|
| Unit tests in TypeScript | `vitest` → `references/core-config.md` |
| Unit and component tests in Angular | `angular-developer` → `references/testing-fundamentals.md` |
| Component tests in React or Vue | `playwright-component-testing` → `references/gallery-spec.md` |
| Unit and API tests in C# | `test-authoring` → `references/scaffold-dotnet-test-project.md` |
| Browser tests, or API tests in TypeScript | `playwright-cli` → `references/test-generation.md`, sections 1.1 and 1.2, then `playwright-best-practices` → `core/configuration.md` |

A load test needs no project. `/qa-load` adds one script.

## Steps

1. **Look for a setup that already works.** If there is one, use it and change nothing. If tests exist but aren't found, repair only the missing link, such as a project that isn't in the solution.
2. **Show the plan and wait for approval:** packages with their versions, files to create or change, and the commands.
3. **Add the smallest setup.** Use the project's package manager, its lockfile and its approved package source.
4. **Write one test for something the application really does.** `expect(true).toBe(true)` proves nothing.
5. **Prove that the test is connected.** Give it a wrong expected value and see it fail. Correct it and see it pass. Then run a filter that matches nothing, which must fail too.
6. **Run it with the command that CI will use,** from a clean install.

## Watch for

- Keep a Karma or Jest setup that works. [Moving to Vitest](https://angular.dev/guide/testing/migrating-to-vitest) is a task of its own.
- Vitest and Playwright both look for `*.spec.ts`. Give each its own folder or file pattern, or one tries to run the other's tests.
- `npm init playwright@latest` can also add example tests and a GitHub workflow. Leave out what the team doesn't want.
- With xUnit v3 4.x, `dotnet test` needs `"test": { "runner": "Microsoft.Testing.Platform" }` in `global.json`.
- With `reuseExistingServer`, Playwright uses whatever already answers on that address, even another application. If the tests see a strange page, check the port first.
- Add `test-results/`, `playwright-report/`, `.playwright-cli/` and `.auth/` to `.gitignore`.

## Return

1. The files and packages you added
2. The command and its counts, and the message from the run that had to fail
3. The lines to add to the QA project facts
4. The next step, usually `/qa-ci`

See [a complete small Playwright setup](references/example.md).

## Example

`/qa-bootstrap This repository has no Playwright tests. Show me what you want to add, then wait for my approval.`
