---
name: qa-http
description: "Write, fix or run tests for Angular HttpClient: requests, responses, interceptors, error messages, double clicks and responses that arrive out of order. Use when a test must control what the server answers without calling it."
argument-hint: "[service or component] [request and expected handling]"
---
# Test Angular HTTP requests

Role: `qa-angular`. Load `qa-rules` and `angular-developer` first, and `vitest` if the project uses Vitest.

Follow Angular's [HTTP testing guide](https://angular.dev/guide/http/testing) for the installed version. For how the application should use `HttpClient`, interceptors and `httpResource`, read `angular-developer` → `references/http-client.md`.

## Steps

1. **Keep the real client code.** Test the component together with its service when the user sees the result.
2. **Set up the test backend** with `provideHttpClient(...)` first, including the interceptors you want to test, then `provideHttpClientTesting()`.
3. **Act, then catch the request** with `http.expectOne({ method, url })`. The URL includes the query string. Check the body, and any header or parameter that matters.
4. **Answer it** with `flush(...)`, or with `error(new ProgressEvent('error'))` when the network fails. Then `await fixture.whenStable()` and check what the user sees.
5. **Call `http.verify()` in `afterEach`** to find requests nobody expected.

## Cases to consider

| Case | How to test it |
|---|---|
| Double click | Leave the first request unanswered, click again and expect no second request. |
| Refused or failed | Flush the real status and error body. Check the message, and that the user's input is still there. |
| Network down | Use `error(...)`. The status is 0. |
| Old response arrives last | Start A, then B. If the client cancels A, check `requestA.cancelled` and answer only B. If not, answer B, then A, and check that B is still shown. |
| Retry | Use fake timers to pass the retry delay, and count the requests. |

Always include one successful case. Otherwise a client that shows an error for every response would pass.

## Watch for

- A request that you caught but never answered isn't reported by `verify()`. Answer it, or check that it was cancelled.
- If you start `firstValueFrom(...)`, answer the request before you `await` it, or the test hangs.
- These tests prove how the client reacts to an answer. Use `/qa-api` to prove that the server gives that answer.

See [a refused save and an accepted one, with the faults they catch](references/example.md).

## Example

`/qa-http Test the draft editor when a save is refused with a 409. The user must see a message and keep what they typed. Also test a normal save.`
