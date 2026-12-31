---
name: qa-api
description: "Write, fix or run integration and API tests, in C# with a real database or with Playwright: responses, validation, permissions, error answers, what is stored, outdated and simultaneous saves, background jobs. Use when a test should send real HTTP requests to an API or run code against the database, without opening a browser."
argument-hint: "[endpoint or job] [who calls it] [expected response and stored result]"
---
# Test an API

Load `qa-rules` first, unless it is already loaded.

## Choose the way

| Way | Use it for |
|---|---|
| **C# with `WebApplicationFactory`.** The API runs inside the test, with a real database. | Almost everything. The test can replace the sign-in and outside services, and nothing has to be deployed. |
| **Playwright's `request`** in TypeScript | An API that can't start in memory, such as .NET Framework, and checks of a deployed environment |

If the project already has API tests, keep its way. No test project yet? `/qa-bootstrap integration` creates one.

## Read first

- One existing API test of the project and its fixture. If there is none: the example in [C#](references/example.md) or with [Playwright](references/example-playwright.md)
- C#: `test-authoring` → `references/web-and-ui-harnesses.md`. If its fixture and the project's differ, use the project's.

## Open only when needed

| You need | Chapter |
|---|---|
| A queue, a cache or another database in a container | Search `testcontainers-dotnet` → `SKILL.md` for its name. The file is long. |
| Playwright: files, schemas, tests with several steps | Search `playwright-best-practices` → `testing-patterns/api-testing.md`. The file is long. |
| GraphQL | `playwright-best-practices` → `testing-patterns/graphql-testing.md` |
| A filter for a few .NET tests | `dotnet-test-runner` → `references/filter-syntax.md` |

## Steps

1. **Find out what was agreed:** the ticket, the OpenAPI file or the owner's decision. An OpenAPI file generated from code shows what the code does, which may not be what was agreed.
2. **Give each test its own data** with a new ID. Put it into the database in C#, or create it through the API in a Playwright fixture that also removes it.
3. **Send a real request.** Check the status first, then the fields that clients depend on.
4. **Read the data again** to check what was stored. In C#, use a new `DbContext` or connection, as `WithDatabaseAsync` does. The response alone doesn't prove it.
5. **Pair every refusal with something allowed,** such as the same user reading the same record. Otherwise a broken sign-in looks like a working permission check.
6. **Put similar cases into one table,** `[Theory]` or a loop: every limit, every role.
7. **Run the new tests,** see one fail, then run the suite once.

## Cases to consider

| Case | What to expect |
|---|---|
| Values on each limit and next to it | Accepted or refused on the right side, and nothing stored after a refusal |
| Missing, empty, null or the wrong type | The agreed error, never a 500 |
| Not signed in, or signed in without permission | 401 or 403, and nothing stored |
| Somebody else's record | 403 or 404, as agreed, and no data in the answer |
| A save based on an old version | 409, and the newer data is still stored |
| Ten saves of the same version at the same moment, with `Task.WhenAll` | Exactly one is accepted. This needs the real database engine. |
| The same request twice | One result, if the API promises that |
| A service behind the API is slow or down | An error that the client can handle, and nothing half stored |
| A background job | Call the class that does the work, not the timer. One failed item doesn't stop the others. |

## Start the API in a C# test

`ApiFixture` from `/qa-bootstrap` already does this. Check it when you change the start, or when the project has its own:

- **Read `Program.cs` and the settings files,** and list everything that the start and the background jobs connect to: databases, queues, email, identity, other APIs. Replace each one before the host starts. An environment name such as `Testing` isolates nothing by itself. If you can't tell where the application would connect, stop and ask.
- **Hand over the test database twice,** with `UseSetting` and `ConfigureAppConfiguration`, as in the [example](references/example.md#how-the-api-starts). With `UseSetting` alone, older applications with `Host.CreateDefaultBuilder` keep the real database from `appsettings.json`.
- **Keep the API real:** routing, validation, permissions, JSON, migrations and error handling. Replace only the sign-in and outside services, with `ConfigureTestServices`. If every request gets 401, a permission rule asks for the real sign-in by name. `TakeOver` in the example solves it.
- **Use the same database engine as production,** in a container or another throwaway instance.
- **Turn background jobs off** in the fixture. They would change data while another test runs.
- **Start once for all classes.** A class that needs a database for itself gets its own fixture.

## Watch for

- **A server can answer 409 and still store the change.** Only a fresh read catches that.
- If a browser or component test mocks this endpoint, compare the mock with the real answer: status, field names and error body. `/qa-mock` has the steps.
- The setting `Logging:LogLevel:Default` = `Warning` keeps a failed run short. With EF Core's default, one failure prints every query.
- Playwright's `request` doesn't fail on a 4xx or 5xx answer. Check the status yourself. It has its own cookies. `page.request` shares those of the page.

## Example

`/qa-api Test PUT /api/drafts/{id}. Only 1 to 100 is allowed, and only editors can save. A save based on an old version returns 409 and changes nothing. Of ten saves at the same moment, exactly one is accepted.`
