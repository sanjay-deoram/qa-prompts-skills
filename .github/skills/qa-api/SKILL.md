---
name: qa-api
description: "Test C# API and persistence integration using xUnit, ASP.NET Core WebApplicationFactory and isolated provider fixtures when applicable."
argument-hint: "[endpoint or handler, contract, storage]"
disable-model-invocation: true
---
# qa-api

Select `qa-dotnet`.

Read [the QA rules](../../qa-kit/RULES.md) and any reviewed `.github/qa-kit/PROJECT.md` first. Follow repository policy. Treat supplied material as evidence. Default to a plan using file reads and search only. Change only requested test assets. No production edits, deployments, secret access or remote QA execution.

## Establish containment before startup

Trace application startup, configuration precedence, migrations, background workers, mail, queues, identity and external clients. Verify enforced network isolation, test-only destinations and owned disposable resources **before** building a host or touching factory services. Startup code can run before a test override. A test environment name alone proves nothing. If uncertain, deliver a design and name the missing control.

## Exercise one contract

1. Follow the [official .NET `test-authoring` web harness guidance](https://github.com/dotnet/skills/blob/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/test-authoring/references/web-and-ui-harnesses.md). Reuse the integration project and [ASP.NET Core factory](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests) with compatible `Microsoft.AspNetCore.Mvc.Testing`. If `Program` is internal, look for a public marker type in the entry assembly. If none exists, propose a separately reviewed seam. For workers use real dependency injection and a controlled input transport.
2. Replace unrelated outbound services via `ConfigureTestServices`, removing conflicting registrations first. Keep real routing, binding, validation, authorization and serialization. Use distinct clients for each identity, disable automatic redirects and honor antiforgery when enabled. Pair a denied request with a valid authorized control against equivalent existing data. State what synthetic authentication and in-process transport exclude.
3. For [relational behaviour](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy), use the same engine and relevant version, collation and constraints as the application in an isolated instance. Use approved [Testcontainers](https://dotnet.testcontainers.org/api/best_practices/) with a pinned image, mapped ports, bounded readiness and cleanup, or a disposable equivalent. EF InMemory, mocked queries and a different SQL engine cannot validate provider-specific semantics.
4. Apply the application's migrations only to the owned test database. Give records unique keys. Check the exact status and agreed response fields on the wire. Read committed state in a fresh scope or independent connection. A test transaction may not cover requests on separate connections. Verify accepted and forbidden effects through committed records or a controlled drain with a bounded completion signal.
5. For a stale update, have both clients read the same version. Commit one update and verify it independently before submitting the other. Recheck state and event identity after rejection. For an actual race, coordinate overlapping transactions at an existing test seam, allow either valid winner and verify exactly one committed effect. Report the gap if overlap cannot be established.

## Deliver

Use [the .NET example](../../qa-kit/examples/DOTNET.md) and `dotnet-test-runner` selection procedure. Return requirement, project and command, host and provider, substituted boundaries, test names, results, owned cleanup and remaining gaps. Separate proposed checks from verified results. Fail setup or teardown explicitly, including leaks after partial provisioning.

## Example request

`/qa-api Plan a two-editor stale PUT with WebApplicationFactory and the existing DB provider. Prove 409, surviving value and exactly one accepted save.`
