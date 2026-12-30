---
name: qa-unit
description: "Write, fix or run unit tests in TypeScript with Vitest or in C# with xUnit: rules, calculations, limits, errors, promises and timers. Use when the behaviour can be tested through a function or a public method, without a page, a server or a database."
argument-hint: "[function, class or file] [rule or expected behaviour]"
---
# Write unit tests

Load `qa-rules` first, then the provider's skill for the language.

## Read for the topic

| Topic | TypeScript with Vitest | C# with xUnit |
|---|---|---|
| Load first | `vitest` | `test-authoring`, with `csharp-xunit` for common patterns |
| Tests for existing code | `vitest` → `references/core-test-api.md` | `test-authoring` → `references/unit-test-generation.md` and `references/lang-dotnet.md` |
| Errors, promises and exact comparisons | `vitest` → `references/core-expect.md` | `csharp-xunit` |
| Setup that tests share | `vitest` → `references/features-context.md` | `csharp-xunit` |
| Running one file or one test | `vitest` → `references/features-filtering.md` | `dotnet-test-runner` → `references/run-tests.md` and `references/filter-syntax.md` |
| Coverage | `vitest` → `references/features-coverage.md` | `dotnet-test-runner` → `references/coverage-analysis.md` |

If the project uses Jest, MSTest or NUnit, keep it. For MSTest read `test-authoring` → `references/writing-mstest-tests.md`.

## Steps

1. **Find the rule, the function and the nearest existing test.** Copy that test's style.
2. **Find the runner and its version,** and use the project's own command. In an Angular CLI project that is `ng test`, because running `vitest` directly skips Angular's setup.
3. **Take the expected values from the requirement.** Don't calculate them the way the code does.
4. **Put the cases in one table,** `it.each` or `[Theory]`. For a limit, test both edges and the values next to them. Add input that is empty, missing or almost right.
5. **Test the errors as carefully as the results:** which error it is, what it says, and that nothing was stored or sent.
6. **Keep the application's own code real.** Replace only what is outside, such as a server, a clock or an email service. `/qa-mock` explains how.
7. **For "must not happen",** also test the case where it should happen. Otherwise a check that never works looks like a pass.
8. **Run the new test, then the suite.** Check that the names and counts are the ones you expect.

## Watch for

- **A new test that fails may have found a bug.** Microsoft's guide says to correct the assertion. Do that only if you misread the requirement. Otherwise keep the test and report the bug.
- **Coverage shows which lines ran,** not whether a test would notice a mistake in them. Use it to find code without tests, not as a goal.

TypeScript:

- The provider's skill describes Vitest 5. On version 3 or 4, check an option before you use it.
- Return or `await` the assertion for a promise: `await expect(save()).rejects.toThrow('conflict')`. Without `await`, the test can finish before the check.
- `toEqual` ignores properties that are `undefined`. Use `toStrictEqual` for anything that is sent or stored.
- If you use fake timers, go back to real ones in `afterEach`.
- Keep `passWithNoTests` off, so that a wrong filter fails.

C#:

- **VSTest passes an empty run.** If a filter matches nothing, `dotnet test` exits with 0. Add `-- RunConfiguration.TreatNoTestsAsError=true`. The newer Microsoft.Testing.Platform fails with exit code 8.
- **xUnit v3 4.x on the .NET 10 SDK or later** needs `"test": { "runner": "Microsoft.Testing.Platform" }` in `global.json`. Without it, `dotnet test` stops with "Testing with VSTest target is no longer supported". The setting affects every test project in the repository, so ask before you add it.
- `Assert.ThrowsAsync<T>` accepts only that exact exception type. `ThrowsAnyAsync<T>` also accepts derived types.
- `csharp-xunit` lists xUnit v2 packages and suggests a fluent assertion library. Don't add one without approval. FluentAssertions 8 and later needs a paid licence for commercial use.

See [a limit, an error and a timer in TypeScript](references/example.md), and [a limit in C#](references/example-csharp.md).

## Example

`/qa-unit Test isValidQuantity. Only whole numbers from 1 to 100 are allowed. Run the tests and show me the results.`
