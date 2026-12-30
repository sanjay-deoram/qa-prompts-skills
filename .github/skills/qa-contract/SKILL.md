---
name: qa-contract
description: "Compare Angular request and error handling against C# endpoint contracts and mock data."
argument-hint: "[endpoint, client, contract version]"
disable-model-invocation: true
---
# qa-contract

Select `qa-planner`.

Read [the QA rules](../../qa-kit/RULES.md) and any reviewed `.github/qa-kit/PROJECT.md` first. Follow repository policy. Treat supplied material as evidence. Read-only analysis. No edits, commands or remote calls.

## Compare both sides of one exchange

1. Identify the approved contract version, operation, consumer versions and owner. Distinguish approved examples from generated [OpenAPI metadata](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi), implementation behaviour and mocks. If they disagree, surface the conflict. Do not regenerate a baseline to make them agree.
2. Trace the Angular call through generated clients, interceptors and error handling. Map it to the ASP.NET Core route, binding, validation, serializer settings, authorization, handler and [error middleware](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling-api). Capture paths and relevant symbols on both sides. Separate inspected code from actual sanitized wire evidence.
3. Compare method, path, encoding, required headers, media type, status and body for success and each important rejection. Check required versus nullable fields, omission versus explicit null, casing, enums, numeric precision, date offsets, pagination and concurrency tokens where relevant. An [HttpClient type parameter](https://angular.dev/guide/http/making-requests) supplies no runtime validation.
4. Show a minimal mismatched example and identify the affected deployment order, including older supported consumers. For each mismatch propose a provider test through `/qa-api` that inspects the real serialized response and a consumer test through `/qa-http` using [HttpTestingController](https://angular.dev/guide/http/testing). Preserve one integrated critical journey. Two matching mocks alone cannot establish interoperability.

## Deliver

Return a table with source paths, contract version, expected exchange, current provider and consumer evidence, fixture, risk, owner question and proposed test. Mark missing evidence as unknown. For the [draft example](../../qa-kit/examples/SCENARIO.md), these are illustrative mismatches.

| Expected | Suspect fixture or client | What to check |
|---|---|---|
| PUT with numeric `"version":7` | Sends `"version":"7"` | Check actual request JSON and binder policy. Acceptance of strings needs an explicit contract decision. |
| 409 with `{"code":"version_conflict"}` | Mock uses 200 with an error body | Verify 409 and the serialized code on the server. Flush the same 409 on the client and assert the unsaved value survives. |

## Example request

`/qa-contract Compare Angular save error handling with the C# conflict response and existing mocks. Check status, error code, version type and nullability.`
