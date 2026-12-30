---
name: qa-http
description: "Test Angular HttpClient, interceptors and component-service integration with controlled responses."
argument-hint: "[service, component or route] [request and response contract] [plan or implement]"
disable-model-invocation: true
---
# qa-http

Select `qa-angular`.

Read [the QA rules](../../qa-kit/RULES.md), repository policies and any reviewed `.github/qa-kit/PROJECT.md`. Plan by default. Implement only explicitly requested tests. No production edits, secret access, deployments or remote QA. Inspect the target and hooks before any approved isolated run.

## Capture a real client request without leaving the process

1. Confirm Angular version, test target, actual client, interceptors and approved contract. Follow the [Angular HTTP testing guide](https://angular.dev/guide/http/testing) and the approved [angular-developer skill](../../qa-kit/SOURCES.md). Check for direct fetch, alternate clients and other side effects beyond Angular's testing backend. Stop if isolation is uncertain.
2. Keep the client real. Include the component for a UI outcome. Configure `provideHttpClientTesting()` in modern TestBed. If supplying `provideHttpClient(...)`, including `withInterceptors([...])`, put it **before** the testing provider. Use the supported setup on older versions. Test one interceptor in isolation before testing chain order where relevant.
3. Trigger the action or subscribe first. For a single observable result, start `firstValueFrom(...)`, capture and settle the request, then await the promise. Waiting for the result before flushing will stall the test.
4. Use `HttpTestingController.expectOne({method, url})` for one request. The URL includes query parameters. If order is immaterial, match method and path with a predicate and check the full parameter set, including repeated values. Assert the relevant body, headers and version using synthetic values. Use `expectNone` for forbidden writes. For intentional duplicates use `match`, assert the exact count and settle each request.
5. Check the specific outcome and `http.verify()` after every test. Matching removes a request from the outstanding list. Verification alone cannot prove a matched request completed. Flush, fail or explicitly prove cancellation for each one.

## Select the failure mode from the requirement

| Case | Exercise and verify |
|---|---|
| Pending save | Hold the first response, observe pending UI, try the second action, assert no duplicate, then complete the first. |
| Server error | Flush the specified error body, HTTP status and status text. Pair the rejection with a success control. Assert distinct user outcomes and no unintended retry over the required window. |
| Transport error | Use `request.error(new ProgressEvent('error'))` to simulate a network failure with status 0. Verify the agreed recovery. |
| Competing reads | Match A before starting B. If the client cancels A, check `a.cancelled` before any response and flush only B. Otherwise flush B then A. Confirm B remains visible. Never globally ignore cancellations. |

## Return

Show the client request checks, observed outcome, replaced dependencies, selected test names, commands and actual results or blockers. The test backend cannot prove server binding, persistence or idempotency. Identify the corresponding `/qa-api` evidence. See the [worked example](../../qa-kit/examples/ANGULAR.md).

## Example request

`/qa-http Implement tests for DraftEditor with its real client. Hold PUT open, reject with 409, and prove the unsaved quantity survives. Include a 200 control and confirm no second write during the observed window.`
