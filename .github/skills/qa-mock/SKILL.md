---
name: qa-mock
description: "Write, fix or run tests with mocks, which replace what a page or class depends on, such as a server, an email service or the clock: slow, refused and failed answers, double clicks, answers in the wrong order. Use when a test must control an answer, for error handling, or when mocks may no longer match the real API."
argument-hint: "[page, component or class] [what to replace] [expected handling]"
---
# Test with mocks

Load `qa-rules` first, then the provider's skill for what you replace:

| Replace | With | Follow |
|---|---|---|
| A server, in a browser test | `page.route()` | `playwright-best-practices` → `architecture/when-to-mock.md`, `advanced/network-advanced.md` and `debugging/error-testing.md` |
| A server, in an Angular test | `HttpTestingController` | Angular's [HTTP testing guide](https://angular.dev/guide/http/testing), and `angular-developer` → `references/http-client.md` |
| A function, a module or the clock in TypeScript | `vi` | `vitest` → `references/features-mocking.md` |
| A service in C# | The project's mocking library | `test-authoring` → `references/unit-test-generation.md`, and `csharp-xunit` |
| The clock in C# | `FakeTimeProvider` | Microsoft's [guide to testing with it](https://learn.microsoft.com/en-us/dotnet/core/extensions/timeprovider-testing) |

If a C# class creates its own clock, file or HTTP client, nothing can be replaced yet. Suggest the smallest change with `dotnet-testability` → `references/testability-obstacle.md`, and leave that change to the developer.

## Steps

1. **Replace only what is outside** the code under test: a service, a clock, chance, a payment. `tdd` → `mocking.md` has the rule. Keep the application's own classes and components real, or the test checks only your mocks.
2. **Take the answer from the real thing:** the OpenAPI file or a recorded answer, with the real status, field names and error body.
3. **Set up the mock before the action,** and let the test fail on a call that nobody expected.
4. **Act, then check both sides:** what was sent, and what the user or the caller gets.
5. **Add one case where everything works.** Otherwise code that reports an error every time would pass.
6. **Undo the mocks** after each test. Then run the new test and the suite.

## Errors to consider

| Case | How to cause it | What to check |
|---|---|---|
| Refused, such as 400, 403 or 409 | Answer with the real status and error body | The right message, and the user's input is still there |
| The service is down | Answer 503 | A message that helps. Nothing looks saved. |
| No connection | `route.abort()`. In Angular, `error(new ProgressEvent('error'))`. | The same. It isn't an HTTP answer, so applications often forget it. |
| A slow answer | Hold the answer back until the test has checked the page | The user sees that something is happening and can't send it twice |
| Double click | Leave the first request unanswered and click again | One request |
| An old answer arrives last | Start A, then B. Answer B, then A. | B is still shown |
| Try again | Fail once, then succeed. Pass the delay with a fake clock. | The number of calls, and one result |
| An answer without content | An empty list, missing optional fields | The page explains it and doesn't break |

## Check that mocks still match the real API

Do this when the API or the client changes, or when the two disagree. Read and search only.

1. Find what was agreed: the OpenAPI file, the ticket or the owner's decision. A file generated from code shows what the code does, which may not be what was agreed.
2. Compare the server, the client and every mock with it: address, body, status and error body, field names, missing and null values, dates and version fields.
3. For each difference, say what users would notice, and suggest a pair of tests: `/qa-api` checks the answer that the server really gives, and `/qa-mock` checks the client with that same answer.

Return a table: field or status, agreed, server, client, mocks, risk, test to add. Then say who has to decide each open point.

## Watch for

- **A mock proves only what the application does with an answer.** `/qa-api` has to prove that the server gives it.
- Playwright: a service worker can answer before `page.route()` sees the request. Set `serviceWorkers: 'block'`.
- Angular: call `provideHttpClient()` before `provideHttpClientTesting()`. `verify()` doesn't report a request that you caught but never answered. If you start `firstValueFrom(...)`, answer the request before you `await` it.
- Vitest: `vi.restoreAllMocks()` doesn't undo fake timers, `vi.stubGlobal`, `vi.stubEnv` or `vi.mock`. Undo each one in `afterEach`.
- NSubstitute and Moq answer a call that you didn't set up with an empty default instead of an error. Check the calls that must not happen too.
- `http.get<Draft>()` doesn't check the answer. The type is only the developer's promise.

Examples:

- [The service is down or the connection is lost, in the browser](references/example.md)
- [A refused save in Angular](references/example-angular.md)
- [An email service and a clock in C#](references/example-csharp.md)
- [A client, an API and a mock that disagree](references/example-contract.md)

## Example

`/qa-mock Test what the draft page does when the service is down or the connection is lost. The user must see that nothing was saved and keep what they typed.`
