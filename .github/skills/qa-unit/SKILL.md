---
name: qa-unit
description: "Write, fix or run unit tests in C# with xUnit or in TypeScript with Vitest: rules, calculations, limits, errors, promises and timers. Also records what old code does before somebody changes it. Use when the behaviour can be tested through a public method or a function, without a page, a server or a database."
argument-hint: "[class, function or file] [rule or expected behaviour]"
---
# Write unit tests

Load `qa-rules` first, unless it is already loaded.

## Read first

- One existing unit test of the project. If there is none: the example in [C#](references/example.md) or [TypeScript](references/example-typescript.md)
- For C#: `csharp-xunit` → `SKILL.md`

## Open only when needed

| You need | C# | TypeScript |
|---|---|---|
| Tests for a class with many branches | `test-authoring` → `references/unit-test-generation.md` | `vitest` → `references/core-test-api.md` |
| Errors, promises, exact comparisons | | `vitest` → `references/core-expect.md` |
| Setup that tests share | | `vitest` → `references/features-context.md` |
| A filter for a few tests | `dotnet-test-runner` → `references/filter-syntax.md` | `vitest` → `references/features-filtering.md` |
| Coverage | `dotnet-test-runner` → `references/coverage-analysis.md` | `vitest` → `references/features-coverage.md` |
| To test a class that creates its own clock, file or HTTP client | `dotnet-testability` → `references/testability-obstacle.md` | |

If the project uses NUnit, MSTest or Jest, keep it. For MSTest: `test-authoring` → `references/writing-mstest-tests.md`.

## Steps

1. **Find the rule and the public method that applies it.** No test project yet? `/qa-bootstrap unit` creates one.
2. **Take the expected values from the requirement.** Don't calculate them the way the code does. If there is no requirement, see "Old code" below.
3. **Put the cases in one table,** `[Theory]` or `it.each`. For a limit, test both edges and the values next to them. Add input that is empty, missing or almost right.
4. **Test the errors as carefully as the results:** which error it is, what it says, and that nothing was stored or sent.
5. **Keep the application's own classes real.** Replace only what is outside, such as a server, a clock or an email service. `/qa-mock` explains how.
6. **For "must not happen",** also test the case where it should happen. Otherwise a check that never works looks like a pass.
7. **Run the new tests,** see one fail for a wrong expected value, then run the suite once.

## Old code

Nobody may know what old code should do. Record what it does today, so that the next change can't alter it by accident:

1. Do this only for code that will be changed soon, or that would hurt people if it broke.
2. Call the public method with realistic values and the values around each condition. Write down what comes back.
3. Label these tests as a record, with `[Trait("Record", "today")]` or `describe('today')`, so that nobody takes them for agreed results.
4. Ask about every result that looks strange. It may be a bug that users already know. Don't correct the code or the expected value yourself.
5. When somebody confirms a result, remove the label and name the requirement.

## Watch for

- **A new test that fails may have found a bug.** Microsoft's chapter says to correct the assertion. Do that only if you misread the requirement. Otherwise keep the test and report the bug.
- C#, Microsoft.Testing.Platform: filter with `--filter-class "*.QuantityPolicyTests"` or `--filter-method "*DRAFT_RULE_01*"`. VSTest uses `--filter "FullyQualifiedName~DRAFT_RULE_01"` and passes when nothing matches. Add `-- RunConfiguration.TreatNoTestsAsError=true` there.
- C#: `Assert.ThrowsAsync<T>` accepts only that exact type. `ThrowsAnyAsync<T>` also accepts derived types.
- C#: `csharp-xunit` lists packages of xUnit v2 and a fluent assertion library. Keep the project's packages. FluentAssertions 8 and later needs a paid licence for commercial use.
- TypeScript: in an Angular project use `npx ng test --watch=false --include="**/name.spec.ts"`. Running `vitest` directly skips Angular's setup.
- TypeScript: write `await expect(save()).rejects.toThrow('conflict')`. Without `await`, the test ends before the check.
- TypeScript: `toEqual` ignores properties that are `undefined`. Use `toStrictEqual` for anything that is sent or stored. Go back to real timers in `afterEach`.

## Example

`/qa-unit Test QuantityPolicy. Only 1 to 100 is allowed. Run the tests and show me the results.`
