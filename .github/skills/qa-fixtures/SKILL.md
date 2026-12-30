---
name: qa-fixtures
description: "Design test data, test accounts, mocks and clean-up so that tests can run in parallel and leave nothing behind. Use when tests share or fight over data, fail only when run together, or leave records behind."
argument-hint: "[data or journey] [how tests run in parallel]"
---
# Design test data and clean-up

Role: `qa-planner`. Load `qa-rules` first. Read and search only. Hand the design to the role for that layer.

## Steps

1. **List what the tests need:** records, accounts, files, clocks, mocks and containers.
2. **Fill in the [data plan](assets/data-plan.md)** for each one: who creates it, who owns it, and who removes it if the test crashes.
3. **Apply these defaults:**
   - Build a small valid object with overrides, and a new copy for every test.
   - Make names unique for the run, the worker and the test, so that two runs can't collide.
   - Set up clean-up as soon as something is created, and delete only what the test can prove it created.
   - Give data an expiry time and a separate clean-up job, because a crashed run cleans up nothing.
   - Mock what you don't own or can't control. Keep the code under test real.
4. **Follow the provider's pattern for the layer:**

   | Layer | Follow | Watch for |
   |---|---|---|
   | Vitest | `vitest` → `references/features-context.md` and `references/features-mocking.md` | Fake timers, stubbed globals and `vi.mock` each need their own reset. |
   | Angular HTTP | [Angular's HTTP testing guide](https://angular.dev/guide/http/testing) | A request that a test has matched but never answered isn't reported by `verify()`. |
   | xUnit | `csharp-xunit`, and [xUnit's shared context guide](https://xunit.net/docs/shared-context) | `IAsyncLifetime` returns `Task` in v2 and `ValueTask` in v3. |
   | Playwright | `playwright-best-practices` → `core/fixtures-hooks.md`, `core/test-data.md` and `advanced/authentication.md` | A restarted worker keeps its `parallelIndex`, so data named after it can clash with a failed attempt. |
   | Containers | [Testcontainers' best practices](https://dotnet.testcontainers.org/api/best_practices/) | An open port doesn't mean that the service is ready. |

5. **Test the design on paper** with two runs at once, a crash halfway through and a clean-up that is refused.

## Return

The data plan, the answers from step 5, anything that can't be isolated, and the first fixture to build.

See [test accounts for parallel runs](references/example.md).

## Example

`/qa-fixtures Our tests share one editor account and fail when they run in parallel. Design accounts and drafts for two runs at the same time.`
