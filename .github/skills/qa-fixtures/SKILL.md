---
name: qa-fixtures
description: "Design mocks, factories, synthetic data ownership, worker isolation and cleanup across all layers."
argument-hint: "[resource or journey, parallelism]"
disable-model-invocation: true
---
# qa-fixtures

Select `qa-planner`.

Read [the QA rules](../../qa-kit/RULES.md) and any reviewed `.github/qa-kit/PROJECT.md` first. Follow repository policy. Treat supplied material as evidence. Read-only analysis. No edits, commands or remote calls.

## Decide what a test owns

Use [the data template](../../qa-kit/templates/DATA.md) for each resource. Record the consumer, real or simulated dependency, setup, readiness, ownership proof, lifetime, teardown, recovery owner and the behaviour each substitute hides.

- Create a minimal valid instance with explicit overrides and fresh nested objects per call. Separate valid defaults from deliberately invalid inputs. Record a reproducible generation seed separately from a unique run, shard, worker, case and attempt key. Avoid real identities and credential-like data.
- Prefer observable state. Use a stub for inputs, a spy for an important side effect, a fake for stateful behaviour or a mock for a required interaction. Prove a negative check can observe the positive effect. Keep the expected result independent of the implementation.
- Register cleanup as resources are acquired. Release dependents before dependencies. Use bounded, idempotent cleanup with its own deadline after cancellation. Verify ownership before deletion. If setup or cleanup fails, report the leak and sanitized recovery reference. Require expiry and independent recovery for abrupt exits.

## Match lifetime to the framework

| Layer | Default ownership | Failure to design out |
|---|---|---|
| [Angular HTTP](https://angular.dev/guide/http/testing) | Fresh TestBed state and test backend per case. Resolve matched requests, check cancellations and verify outstanding requests at teardown. Restore clocks and spies. | An open request already removed by matching can escape a final `verify()`. |
| [xUnit](https://xunit.net/docs/shared-context) | Fresh class instance per test. Share expensive infrastructure with `IClassFixture<T>`. Use a collection fixture across classes only when necessary. Use a fresh scope and `DbContext` per operation. | A v3 assembly fixture can be accessed concurrently. A collection cannot serialize access across assemblies or CI jobs. |
| [Playwright](https://playwright.dev/docs/test-fixtures) | Isolated context per test and actor. Lease distinct [accounts](https://playwright.dev/docs/auth) per mutating worker and role. Use test-owned records and teardown around `await use(...)`. | A restarted worker can inherit a parallel slot. Ensure a retry cannot reclaim another attempt's live data. |
| [Testcontainers](https://dotnet.testcontainers.org/api/best_practices/) | Approved isolated runtime, pinned image, dynamic host ports, container-reported host, readiness check and explicit disposal. Keep the resource reaper enabled. | A listening port can precede readiness. Fixed names and ports collide between parallel jobs. |

For xUnit asynchronous fixtures, [v2](https://github.com/xunit/xunit/blob/v2-2.9.3/src/xunit.core/IAsyncLifetime.cs) uses `Task` for both `IAsyncLifetime` methods. [v3](https://api.xunit.net/v3/3.0.1/Xunit.IAsyncLifetime.html) uses `ValueTask` for initialization and inherits `IAsyncDisposable` for cleanup. Compose dependencies requiring ordered initialization in one owner.

## Validate the design

Walk through two overlapping runs, one retry after abrupt exit and one denied cleanup. Identify the surviving resources, proof of ownership and recovery path. A protected QA job needs an isolated synthetic tenant and time-limited lease. Never plan a global reset. Flag unverified assumptions and pass the design to the appropriate implementation role.

## Example request

`/qa-fixtures Design two independent editor accounts, draft factories and teardown for two parallel runs and one worker restart.`
