---
name: qa-bootstrap
description: "Set up the first test projects from tested templates: unit and integration tests in C# with a real database, component tests in Angular, and browser tests with Playwright. Use when a repository has no tests of that kind, or when its tests exist but aren't found or run."
argument-hint: "[kinds of tests: unit, integration, web, e2e] [application or project]"
---
# Set up the first test projects

Load `qa-rules` first, unless it is already loaded.

## Steps

1. **Look for a setup that already works.** If there is one, use it. If tests exist but aren't found, repair only the missing link, such as a project that isn't in the solution.
2. **Plan with the script.** It reads the repository and changes nothing:

   ```sh
   node <folder of this skill>/scripts/scaffold.mjs unit integration web e2e --folder <repository>
   ```

   | Kind | You get |
   |---|---|
   | `unit` | `tests/<App>.UnitTests` next to the solution, made by xUnit's own template |
   | `integration` | `tests/<App>.IntegrationTests`: the real API in memory with PostgreSQL or SQL Server in a container. The tables come from EF Core's migrations or from your SQL files. |
   | `web` | A helper for component tests in the Angular project |
   | `e2e` | `e2e/`: Playwright with one sign-in for each role, two smoke tests and lint rules |

   If it can't decide, it lists the choices. Add the option that it names, such as `--context`. With several applications, run it once for each `--api`.
3. **Show the plan and wait for approval:** packages, files, and everything under "Notes", because some of it affects the whole repository.
4. **Run the same command with `--apply`.** It never overwrites a file. Don't write these files yourself, and don't read them all. It lists every line marked `CHANGE`. Open only those, and adjust them to this application:
   - `ApiFixture.cs`: the addresses in `appsettings.json` have made-up values already, and a note names the settings that have none. Read `Program.cs` and replace every service that leaves the computer. Without migrations, also check how the database gets its tables.
   - `TestSignIn.cs`: the claims that the permission rules read
   - `playwright.config.ts`: how the application starts, with its database
   - `accounts.ts`, `sign-in.setup.ts`, `smoke.spec.ts`: accounts, sign-in and first page
5. **Write one small test of each kind** for something the application really does. A permission is a good first integration test. `Assert.True(true)` proves nothing.
6. **Prove that each kind is connected.** Break something and see the test fail, then undo it. Run a filter that matches nothing, which must fail too.
7. **Run everything with the commands that CI will use.** Then continue with `/qa-ci` in a new chat.

## Open only when needed

The script covers the usual setup. For the rest:

| You need | Follow |
|---|---|
| Vitest without Angular | `vitest` → `references/core-config.md` |
| Component tests in React or Vue | `playwright-component-testing` → `references/gallery-spec.md` |
| .NET Framework, or old project files with a `packages.config` | `test-authoring` → `references/lang-dotnet.md` |
| To repair a .NET test project that isn't found | `test-authoring` → `references/scaffold-dotnet-test-project.md` |
| A database that comes from a `.sqlproj` | Package `Microsoft.SqlServer.DacFx`, in `InitializeAsync`: `new DacServices(connectionString).Deploy(DacPackage.Load(<file.dacpac>), <database>, upgradeExisting: true)`. An old `.sqlproj` builds only on Windows. [Converted](https://learn.microsoft.com/en-us/sql/tools/sql-database-projects/howto/convert-original-sql-project), it also builds on Linux. |
| Another database, a queue or a cache in a container | Search `testcontainers-dotnet` → `SKILL.md` for its name. Don't read the whole file, it is long. |
| Angular tests that don't start | `angular-developer` → `references/testing-fundamentals.md` |
| More options for Playwright | `playwright-best-practices` → `core/configuration.md` |

A load test needs no project. `/qa-load` adds one script.

## Watch for

- **`MSB1001: Unknown switch` for `--project`** means that `global.json` has no `"test": { "runner": "Microsoft.Testing.Platform" }`. That setting affects every test project. If older ones or an SDK before .NET 10 need VSTest, the script sets up the new ones for VSTest too.
- **`may lead to a real server`, `The API uses the database …`:** these checks in `ApiFixture.cs` protect real databases. Correct the setting that they name. Never remove a check.
- **The repository's own analyzers reject test code:** add only those rules to `NoWarn` in `tests/Directory.Build.props`.
- **`Program` can't be found** in an API on .NET 8 or 9 with top-level statements. It needs `public partial class Program { }` at the end of `Program.cs`. That is a change to the application, so ask first.
- **No Docker:** set `TEST_DATABASE` to the connection string of a server that tests may use. They create their own databases there and remove them.
- Keep a Karma or Jest setup that works. [Moving to Vitest](https://angular.dev/guide/testing/migrating-to-vitest) is a task of its own. Do it first if Karma runs nothing but generated tests such as `should create`.
- Vitest and Playwright both look for `*.spec.ts`. Keep them in separate folders, or one tries to run the other's tests.
- With `reuseExistingServer`, Playwright uses whatever already answers on that address, even another application. If the tests see a strange page, check the port first.
- .NET 8 and 9 have been out of support since 10 November 2026. Tests still work there, but tell the user.

## Return

1. The files and packages you added, and what you adjusted
2. For each kind: the command, its counts, and the message from the run that had to fail
3. The lines to add to the QA project facts
4. The next step, usually `/qa-ci`

See [an application that gets its first four kinds of tests](references/example.md).

## Example

`/qa-bootstrap This repository has no tests. Set up unit, integration, component and browser tests. Show me what you want to add, then wait for my approval.`
