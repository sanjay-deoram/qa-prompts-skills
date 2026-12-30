---
name: qa-xunit
description: "Write, fix or run xUnit unit tests for C# rules, calculations, handlers and other classes. Use when the behaviour can be tested through a public method without starting the web application. For endpoints, permissions or a database use qa-api."
argument-hint: "[class or method] [rule or expected behaviour]"
---
# Test C# logic with xUnit

Role: `qa-dotnet`. Load `qa-rules` and `test-authoring` first, and `dotnet-test-runner` to run the tests.

## Read for the topic

| Topic | Reference |
|---|---|
| Adding tests to existing code | `test-authoring` → `references/unit-test-generation.md` and `references/lang-dotnet.md` |
| A reminder of common xUnit patterns | `csharp-xunit` |
| The right command for this project | `dotnet-test-runner` → `references/run-tests.md` |
| Running a selection of tests | `dotnet-test-runner` → `references/filter-syntax.md` |
| Coverage | `dotnet-test-runner` → `references/coverage-analysis.md` |
| A clock, file system or static call in the way | `dotnet-testability` → `references/testability-obstacle.md` |

If the project uses MSTest or NUnit, keep it. For MSTest read `test-authoring` → `references/writing-mstest-tests.md`.

## Steps

1. **Find the rule, the public method and the nearest existing test.** Copy that test's style.
2. **Find the SDK, xUnit version and test platform** in `global.json`, the project file and `Directory.*.props`. The command depends on them.
3. **Use a `[Theory]`** for one rule with several values, and a `[Fact]` for one situation. For a limit, test both edges and the values next to them.
4. **Take expected values from the requirement.** Don't calculate them the way the code does.
5. **Replace only outside dependencies,** such as a message bus or clock. Keep the application's own classes real.
6. **For "must not happen",** also test the case where it should happen, so that you know the check works.
7. **Run the class, then the project.** Check that the names and counts are the ones you expect.

## Watch for

- **VSTest passes an empty run.** If a filter matches nothing, `dotnet test` exits with 0. Add `-- RunConfiguration.TreatNoTestsAsError=true`. The newer Microsoft.Testing.Platform fails with exit code 8.
- **xUnit v3 4.x on the .NET 10 SDK or later** needs `"test": { "runner": "Microsoft.Testing.Platform" }` in `global.json`. Without it, `dotnet test` stops with "Testing with VSTest target is no longer supported". The setting affects every test project in the repository, so ask before you add it.
- `Assert.ThrowsAsync<T>` accepts only that exact exception type. `ThrowsAnyAsync<T>` also accepts derived types.
- `csharp-xunit` lists xUnit v2 packages and suggests a fluent assertion library. Don't add one without approval. FluentAssertions 8 and later needs a paid licence for commercial use.

See [a limit, the commands for each platform and the fault it catches](references/example.md).

## Example

`/qa-xunit Test the quantity rule. Only 1 to 100 is allowed. Run the tests and show me the results.`
