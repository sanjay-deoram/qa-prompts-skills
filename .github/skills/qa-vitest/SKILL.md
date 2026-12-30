---
name: qa-vitest
description: "Write, fix or run Vitest tests for plain TypeScript: functions, service logic, promises, timers and mocks. Use when the code under test needs no Angular rendering. For components use qa-angular, for HttpClient use qa-http."
argument-hint: "[file or function] [expected behaviour]"
---
# Test TypeScript logic with Vitest

Role: `qa-angular`. Load `qa-rules` and `vitest` first.

## Read for the topic

| Topic | Reference |
|---|---|
| Tables of cases, test options | `vitest` → `references/core-test-api.md` |
| Matchers, errors and promises | `vitest` → `references/core-expect.md` |
| Mocks, spies, timers and dates | `vitest` → `references/features-mocking.md` |
| Setup shared between tests | `vitest` → `references/features-context.md` |
| Running one file or test | `vitest` → `references/features-filtering.md` |

## Steps

1. **Check the installed version** in the lockfile. The provider skill describes Vitest 5. On version 3 or 4, check an option before you use it.
2. **Use the project's own command.** In an Angular CLI project, run tests with `ng test`. Running `vitest` directly skips Angular's compilation and setup.
3. **Write the test through the exported function.** Take the expected value from the requirement. For a limit, test both edges and the values next to them in one `it.each` table.
4. **Replace only the edge of the code.** Pass in a `vi.fn()` where you can. Use `vi.mock` when there is no other way in.
5. **For "must not happen",** also test the case where it should happen. That proves the spy is connected.
6. **Run the file, then the suite.** Check that your test names appear with the count you expect.

## Watch for

- Return or `await` the assertion for a promise: `await expect(save()).rejects.toThrow('conflict')`. Without `await`, a test can finish before the check.
- `toEqual` ignores properties that are `undefined`. Use `toStrictEqual` for request bodies.
- `vi.restoreAllMocks()` doesn't undo fake timers, `vi.stubGlobal`, `vi.stubEnv` or `vi.mock`. Undo each one you use in `afterEach`.
- `vi.clearAllMocks()` clears the calls but keeps the fake behaviour.
- Keep `passWithNoTests` off, so that a wrong filter fails.

See [a limit and a timer, with the faults they catch](references/example.md).

## Example

`/qa-vitest Test isValidQuantity. Only whole numbers from 1 to 100 are allowed. Run the tests and show me the results.`
