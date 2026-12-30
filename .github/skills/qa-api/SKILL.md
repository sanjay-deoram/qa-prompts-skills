---
name: qa-api
description: "Write, fix or run ASP.NET Core integration tests: endpoints, validation, permissions, database writes, stale or simultaneous updates and error responses. Use when a test has to send a real HTTP request to the API or check what was stored."
argument-hint: "[endpoint] [who calls it] [expected response and stored result]"
---
# Test an ASP.NET Core API

Role: `qa-dotnet`. Load `qa-rules` and `test-authoring` first, and `dotnet-test-runner` to run the tests.

Follow `test-authoring` → `references/web-and-ui-harnesses.md` for the test host, gRPC, forms and Blazor. For details of the installed version use Microsoft's [integration testing guide](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests).

## Before you start the application

Read `Program.cs` and the settings files. List everything that startup and background services connect to: databases, queues, email, identity and other APIs. Replace or redirect each one before the host starts. An environment name such as `Testing` isolates nothing by itself.

If you can't tell where the application would connect, stop and ask.

## Steps

1. **Reuse the project's test host.** If there is none, build one on `WebApplicationFactory<Program>`.
2. **Keep the API real:** routing, validation, permissions, JSON and error handling. Replace the sign-in and outside services with `ConfigureTestServices`.
3. **Use the same database engine as production,** in a container or another throwaway instance. Microsoft advises against the EF Core in-memory provider for testing, because it doesn't behave like a real database. SQLite also differs from SQL Server and PostgreSQL.
4. **Send a real request.** Check the status code and the JSON fields that clients depend on.
5. **Check what was stored** through a new `DbContext` or connection. The response alone doesn't prove it.
6. **Pair every refusal with something allowed,** such as the same user reading the same record. Otherwise a broken sign-in looks like a working permission check.
7. **Give each test its own records,** and remove the database when the tests finish.

## Watch for

- A server can answer 409 and still store the change. Only a fresh read catches that.
- A test sign-in proves the permission rules. It doesn't prove the real login.
- One save after another shows that old data is refused. It doesn't show what happens when two saves overlap. For that, make both requests reach the same point before either finishes, then check that exactly one won. If the code offers no way to do that, report the gap instead of adding a sleep.
- The class behind `WebApplicationFactory<T>` can be any public type in the API project. If there is none, report it. Don't change the application to suit the test.

See [a stale save and a read-only user, with the faults they catch](references/example.md).

## Example

`/qa-api Test saving a draft. A save based on an old version must return 409 and must not change the stored draft. A read-only user must get 403.`
