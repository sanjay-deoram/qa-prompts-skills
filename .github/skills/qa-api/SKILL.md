---
name: qa-api
description: "Write, fix or run API and integration tests with Playwright or in C#: responses, validation, permissions, error answers, what is stored in the database, and outdated or simultaneous updates. Use when a test should send real HTTP requests to a running API without opening a browser."
argument-hint: "[endpoint] [who calls it] [expected response and stored result]"
---
# Test an API

Load `qa-rules` first. Then follow the provider for the way you test:

| Way | Use it when | Follow |
|---|---|---|
| Playwright's `request`, in TypeScript | the project has Playwright, or no API tests yet | `playwright-best-practices` → `testing-patterns/api-testing.md` or `testing-patterns/graphql-testing.md`, and Playwright's [API testing guide](https://playwright.dev/docs/api-testing) |
| C# with xUnit | the project tests its ASP.NET Core API in C#, or a test has to replace the sign-in or a service | `test-authoring` → `references/web-and-ui-harnesses.md`, with `csharp-xunit` for common patterns and `dotnet-test-runner` → `references/run-tests.md` for the command |

If the project already has API tests, keep its way.

## Steps

1. **Find out what was agreed:** the ticket, the OpenAPI file or the owner's decision. An OpenAPI file generated from code shows what the code does, which may not be what was agreed.
2. **Give each test its own data.** Create it through the API in a fixture and remove it afterwards.
3. **Send a real request.** Check the status first, then the fields that clients depend on.
4. **Read the data again** to check what was stored. The response alone doesn't prove it.
5. **Pair every refusal with something allowed,** such as the same user reading the same record. Otherwise a broken sign-in looks like a working permission check.
6. **Run the new test, then the suite.** Check that the names and counts are the ones you expect.

## Cases to consider

| Case | What to expect |
|---|---|
| Values on each limit and next to it | Accepted or refused on the right side, and nothing stored after a refusal |
| Missing, empty, null or the wrong type | The agreed error, never a 500 |
| Not signed in, or signed in without permission | 401 or 403, and nothing stored |
| Somebody else's record | 403 or 404, as agreed, and no data in the answer |
| A save based on an old version | 409, and the newer data is still stored |
| The same request twice | One result, if the API promises that |
| A service behind the API is slow or down | An error that the client can handle, and nothing half stored. In C#, `ConfigureTestServices` can replace that service. |

## C# tests that start the application

- **First read `Program.cs` and the settings files.** List everything that startup and background services connect to: databases, queues, email, identity and other APIs. Replace or redirect each one before the host starts. An environment name such as `Testing` isolates nothing by itself. If you can't tell where the application would connect, stop and ask.
- **Reuse the project's test host.** If there is none, build one on `WebApplicationFactory<Program>`, as in Microsoft's [integration testing guide](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests).
- **Keep the API real:** routing, validation, permissions, JSON and error handling. Replace the sign-in and outside services with `ConfigureTestServices`.
- **Use the same database engine as production,** in a container or another throwaway instance. Microsoft advises against the EF Core in-memory provider for testing, because it doesn't behave like a real database.
- **Read what was stored through a new `DbContext`** or connection.

## Watch for

- A server can answer 409 and still store the change. Only a fresh read catches that.
- Playwright's `request` doesn't fail on a 4xx or 5xx answer. Check the status yourself.
- The `request` fixture has its own cookies. `page.request` shares those of the page.
- If a browser test mocks this endpoint, compare the mock with the real answer: status, field names and error body. `/qa-mock` has the steps.
- One save after another shows that old data is refused. It doesn't show what happens when two saves overlap. For that, both requests must reach the same point before either finishes. If the application offers no way to do that, report the gap instead of adding a sleep.
- **VSTest passes an empty run.** If a filter matches nothing, `dotnet test` exits with 0. Add `-- RunConfiguration.TreatNoTestsAsError=true`. The newer Microsoft.Testing.Platform fails with exit code 8.
- **xUnit v3 4.x on the .NET 10 SDK or later** needs `"test": { "runner": "Microsoft.Testing.Platform" }` in `global.json`. The setting affects every test project in the repository, so ask before you add it.
- `csharp-xunit` lists xUnit v2 packages and suggests a fluent assertion library. Don't add one without approval. FluentAssertions 8 and later needs a paid licence for commercial use.

See [limits and an outdated save with Playwright](references/example.md), and [the same save and a permission in C#](references/example-csharp.md).

## Example

`/qa-api Test saving a draft. Only 1 to 100 is allowed. A save based on an old version must return 409 and must not change the stored draft.`
