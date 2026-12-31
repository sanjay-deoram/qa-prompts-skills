---
name: qa-mutation
description: "Find out what the tests would miss. Stryker puts small faults into C# or TypeScript code, runs the tests for each fault, and shows the ones that no test noticed. Use for code with serious risks when coverage looks good but nobody knows what the tests prove, before old code is changed, or when asked for mutation testing."
argument-hint: "[file or class] [its tests]"
---
# Find faults that no test notices

Load `qa-rules` first, unless it is already loaded.

Coverage shows which lines ran. Mutation testing shows which mistakes the tests would catch. It is slow for the computer but cheap in credits, because Stryker does the work and a script reads the result.

## Steps

1. **Choose one to three files** whose mistakes would hurt: limits, money, permissions, saving. Not the whole application.
2. **Run their tests.** They must all pass. If the files have no tests yet, write those first.
3. **Set up Stryker** if the project doesn't have it, after approval. See below.
4. **Run it for the chosen files,** then read the result with the script. Never open the report and never print Stryker's own table. Both are far too long.

   | Code | Folder | Command | Report |
   |---|---|---|---|
   | C# | the unit test project | `dotnet stryker --mutate "**/QuantityPolicy.cs" --output StrykerOutput` | `StrykerOutput/reports/mutation-report.json` |
   | TypeScript | the folder with `package.json` | `npx stryker run --mutate src/app/drafts/draft-page.ts --logLevel error` | `reports/mutation/mutation.json` |

   ```sh
   node <folder of this skill>/scripts/survivors.mjs <report>
   ```

   It prints the share of faults that were caught, and every fault that no test noticed with file, line and change.
5. **Decide about each fault.** Ask what a user would notice if this fault were in the application:
   - **Somebody would notice: a test is missing.** Take the expected result from the requirement and write the test with the skill for its level. Several faults often need only one test.
   - **Nobody would notice: leave it.** A second lock behind the first one, a log text or an internal name isn't worth a test. Write down the reason in a few words.
   - **Nobody has decided what should happen: ask.** That is a gap in the requirement, and sometimes a bug.
6. **Run the same command again** and compare.

## Set up Stryker

**C#:** `dotnet new tool-manifest` if the repository has none, then `dotnet tool install dotnet-stryker`. Add `stryker-config.json` to the unit test project. `project` is only the file name of the project that gets the faults:

```json
{
  "stryker-config": {
    "project": "Shop.Domain.csproj",
    "test-runner": "mtp",
    "reporters": ["json"],
    "verbosity": "error"
  }
}
```

xUnit v3 needs `mtp`. xUnit v2 and other test projects that run with VSTest need `vstest`.

If xUnit v3 runs with VSTest in this repository, its package is `xunit.v3.mtp-off`, and Stryker can't start the tests. Use the package `xunit.v3` and add `<IsTestingPlatformApplication>false</IsTestingPlatformApplication>` to the test project. `dotnet test` then works as before, and Stryker can use `mtp`.

**Angular:** `npm install --save-dev @stryker-mutator/core`. Add `stryker.config.json` next to `package.json`:

```json
{
  "$schema": "./node_modules/@stryker-mutator/core/schema/stryker-schema.json",
  "testRunner": "command",
  "commandRunner": { "command": "npx ng test --watch=false" },
  "mutate": ["src/app/**/*.ts", "!src/**/*.spec.ts", "!src/app/app.config.ts"],
  "ignorers": ["angular"],
  "reporters": ["json"]
}
```

**Vitest without Angular:** also install `@stryker-mutator/vitest-runner`, and use `"testRunner": "vitest"` without `commandRunner` and `ignorers`. This is much faster.

Add `StrykerOutput/`, `.stryker-tmp/` and `reports/` to `.gitignore`. For other options of Stryker.NET, follow `run-stryker` → `SKILL.md`.

## Watch for

- **If no fault was caught at all,** Stryker probably couldn't run the tests. The script says so. That isn't a result.
- **Don't aim for 100%.** A test that exists only to catch a fault nobody would notice makes later changes harder and protects nothing.
- **Never copy the expected result from the code.** The test would then confirm a bug.
- **"In code that no test runs"** means that a test is missing completely. Start there.
- **Don't let the percentage stop a merge.** Run mutation tests every week with the template of `/qa-ci`, and put new faults into the backlog.

## Return

1. The share of caught faults before and after, with the command
2. The tests you added, and what each one protects
3. The faults you left, with a reason for each
4. Open questions, and who can answer them

See [a page whose tests all passed and still missed eleven faults](references/example.md).

## Example

`/qa-mutation Would the tests of web/src/app/drafts/draft-page.ts notice a fault? Add the tests that are worth it.`
