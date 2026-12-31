---
name: qa-mock
description: "Write, fix or run tests with mocks, which replace what a page or class depends on, such as a server, an email service or the clock: slow, refused and failed answers, double clicks, retries, answers in the wrong order. Use when a test must control an answer, for error handling, or when mocks may no longer match the real API."
argument-hint: "[page, component or class] [what to replace] [expected handling]"
---
# Test with mocks

Load `qa-rules` first, unless it is already loaded.

## Read first

- One existing test of the project that replaces the same thing. If there is none, one example: [a server in Angular](references/example.md), [an email service and a clock in C#](references/example-csharp.md) or [a server in a browser test](references/example-browser.md)
- `tdd` → `mocking.md`: what to replace and what to keep

## Open only when needed

| You replace | With | Chapter |
|---|---|---|
| A server, in an Angular test | `HttpTestingController` | `angular-developer` → `references/http-client.md`, and Angular's [HTTP testing guide](https://angular.dev/guide/http/testing) |
| A server, in a browser test | `page.route()` | `playwright-best-practices` → `debugging/error-testing.md`. For streams, uploads or many routes: `advanced/network-advanced.md` |
| A function, a module or the clock in TypeScript | `vi` | `vitest` → `references/features-mocking.md` |
| A class in C# that can't be replaced, because the code creates it | The smallest change that makes it possible | `dotnet-testability` → `references/testability-obstacle.md`. Suggest the change to the developer. |
| The clock in C#, with timers | `FakeTimeProvider` | Microsoft's [guide](https://learn.microsoft.com/en-us/dotnet/core/extensions/timeprovider-testing) |

## Steps

1. **Replace only what is outside** the code under test: a service, a clock, chance, a payment. Keep the application's own classes and components real, or the test checks only your mocks.
2. **Take the answer from the real thing:** the OpenAPI file or a recorded answer, with the real status, field names and error body.
3. **Set up the mock before the action,** and let the test fail on a call that nobody expected.
4. **Act, then check both sides:** what was sent, and what the user or the caller gets.
5. **Add one case where everything works.** Otherwise code that reports an error every time would pass.
6. **Undo the mocks** after each test. Then run the new test, and the suite once.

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

Return a table: field or status, agreed, server, client, mocks, risk, test to add. Then say who has to decide each open point. See [a client, an API and a mock that disagree](references/example-contract.md).

## Watch for

- **A mock proves only what the application does with an answer.** `/qa-api` has to prove that the server gives it.
- Angular: call `provideHttpClient()` before `provideHttpClientTesting()`. `verify()` doesn't report a request that you caught but never answered. If you start `firstValueFrom(...)`, answer the request before you `await` it.
- C#: NSubstitute and Moq answer a call that you didn't set up with an empty default instead of an error. Check the calls that must not happen too. Keep the mocking library that the project has.
- Playwright: a service worker can answer before `page.route()` sees the request. Set `serviceWorkers: 'block'`.
- Vitest: `vi.restoreAllMocks()` doesn't undo fake timers, `vi.stubGlobal`, `vi.stubEnv` or `vi.mock`. Undo each one in `afterEach`.
- `http.get<Draft>()` doesn't check the answer. The type is only the developer's promise.

## Example

`/qa-mock Test web/src/app/drafts/draft-page.ts. After a 409 and after a 503 the typed quantity stays and a message says that nothing was saved. A double click saves once.`
