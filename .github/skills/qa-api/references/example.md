# Example: limits, permissions and simultaneous saves in C#

Checked with xUnit 4.0.4 (the v3 packages) on .NET 10 with PostgreSQL 18 in a container. The files are in `examples/drafts` in this kit's repository.

The requirements:

- `PUT /api/drafts/{id}` takes a quantity from 1 to 100 and the version the user started from. If the stored version is newer, the API answers 409 with `{"code":"version_conflict"}` and stores nothing.
- Only editors can save. Readers get 403. Without a sign-in it is 401.

```text
/qa-api Test PUT /api/drafts/{id}. Only 1 to 100 is allowed, and only editors can save.
A save based on an old version returns 409 and changes nothing.
Of ten saves at the same moment, exactly one is accepted.
```

## The tests

`tests/Drafts.IntegrationTests/DraftApiTests.cs`:

```csharp
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Drafts.Api;
using Drafts.Domain;
using Drafts.IntegrationTests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Drafts.IntegrationTests;

public sealed class DraftApiTests(ApiFixture api)
{
    private static CancellationToken Stop => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(0, HttpStatusCode.BadRequest, 10)]
    [InlineData(1, HttpStatusCode.OK, 1)]
    [InlineData(100, HttpStatusCode.OK, 100)]
    [InlineData(101, HttpStatusCode.BadRequest, 10)]
    public async Task DRAFT_API_01_StoresOnly1To100(int quantity, HttpStatusCode status, int stored)
    {
        var draft = await AddDraftAsync(quantity: 10);
        using var editor = api.SignInAs("editor");

        using var response = await editor.PutAsJsonAsync($"/api/drafts/{draft.Id}", new { quantity, version = 1 }, Stop);

        Assert.Equal(status, response.StatusCode);
        Assert.Equal(stored, (await ReadAsync(draft.Id)).Quantity);
    }

    [Fact]
    public async Task DRAFT_API_02_RefusesSaveBasedOnOldVersion()
    {
        var draft = await AddDraftAsync(quantity: 10);
        using var editor = api.SignInAs("editor");

        using var accepted = await editor.PutAsJsonAsync($"/api/drafts/{draft.Id}", new { quantity = 11, version = 1 }, Stop);
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);

        using var refused = await editor.PutAsJsonAsync($"/api/drafts/{draft.Id}", new { quantity = 12, version = 1 }, Stop);
        Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);
        var error = await refused.Content.ReadFromJsonAsync<JsonElement>(Stop);
        Assert.Equal("version_conflict", error.GetProperty("code").GetString());

        // The answer alone doesn't prove what was stored.
        var stored = await ReadAsync(draft.Id);
        Assert.Equal((11, 2), (stored.Quantity, stored.Version));
    }

    [Theory]
    [InlineData(null, HttpStatusCode.Unauthorized, HttpStatusCode.Unauthorized)]
    [InlineData("reader", HttpStatusCode.OK, HttpStatusCode.Forbidden)]
    [InlineData("editor", HttpStatusCode.OK, HttpStatusCode.OK)]
    public async Task DRAFT_API_03_LetsOnlyEditorsSave(string? role, HttpStatusCode read, HttpStatusCode save)
    {
        var draft = await AddDraftAsync(quantity: 10);
        using var client = api.SignInAs(role);

        using var readResponse = await client.GetAsync($"/api/drafts/{draft.Id}", Stop);
        using var saveResponse = await client.PutAsJsonAsync($"/api/drafts/{draft.Id}", new { quantity = 11, version = 1 }, Stop);

        Assert.Equal((read, save), (readResponse.StatusCode, saveResponse.StatusCode));
        Assert.Equal(save == HttpStatusCode.OK ? 11 : 10, (await ReadAsync(draft.Id)).Quantity);
    }

    [Fact]
    public async Task DRAFT_API_04_AcceptsOnlyOneOfManySimultaneousSaves()
    {
        var draft = await AddDraftAsync(quantity: 10);
        using var editor = api.SignInAs("editor");

        var statuses = await Task.WhenAll(Enumerable.Range(11, 10).Select(async quantity =>
        {
            using var response = await editor.PutAsJsonAsync($"/api/drafts/{draft.Id}", new { quantity, version = 1 }, Stop);
            return response.StatusCode;
        }));

        Assert.Equal(1, statuses.Count(status => status == HttpStatusCode.OK));
        Assert.Equal(9, statuses.Count(status => status == HttpStatusCode.Conflict));
        Assert.Equal(2, (await ReadAsync(draft.Id)).Version);
    }
```

The class ends with two small helpers. They use the database directly, so a test doesn't depend on another endpoint:

```csharp
    private async Task<Draft> AddDraftAsync(int quantity)
    {
        var draft = new Draft { OwnerEmail = "owner@test.example", Quantity = quantity };
        await api.WithDatabaseAsync(db => { db.Add(draft); return db.SaveChangesAsync(Stop); });
        return draft;
    }

    private Task<Draft> ReadAsync(Guid id) =>
        api.WithDatabaseAsync(db => db.Drafts.AsNoTracking().SingleAsync(draft => draft.Id == id, Stop));
```

- Every test creates its own draft, so all tests can run at the same time in one database.
- `DRAFT_API_03` also reads the draft. Without that, a sign-in that never works would look like a working permission rule.
- `DRAFT_API_04` proves what `DRAFT_API_02` can't: that the check and the save are one step in the database.

## How the API starts

`Infrastructure/ApiFixture.cs` comes from `/qa-bootstrap integration`. It starts the real API once for all test classes. This is the part that differs from application to application:

```csharp
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing"); // Not Development, so no test reads the settings of a developer.
        var settings = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase)
        {
            ["ConnectionStrings:Drafts"] = connectionString,
            ["Mail:Url"] = "http://mail.invalid/",
            ["Logging:LogLevel:Default"] = "Warning", // A failed test then prints its cause, not every query.
            // Before EF Core creates a database, it looks for it and logs a failure. That one is expected.
            ["Logging:LogLevel:Microsoft.EntityFrameworkCore.Database.Connection"] = "None",
        };
        // UseSetting is early enough for a Program.cs that reads its settings at once. With Host.CreateDefaultBuilder, as in
        // older applications, appsettings.json comes after it and would lead to the real database. So add them last, too.
        foreach (var (name, value) in settings) builder.UseSetting(name, value);
        builder.ConfigureAppConfiguration(files => files.AddInMemoryCollection(settings));
        builder.ConfigureServices((host, _) => NoNetwork.Check(host.Configuration, settings));

        builder.ConfigureTestServices(services =>
        {
            // Background jobs would change data while a test runs. Start one in the test that needs it.
            foreach (var job in services.Where(IsJobOfTheApplication).ToList()) services.Remove(job);

            services.RemoveAll<IMailer>();
            services.AddSingleton<IMailer>(Mailer);

            // A forgotten replacement fails here instead of reaching a real service.
            services.ConfigureHttpClientDefaults(http => http.ConfigurePrimaryHttpMessageHandler(() => new NoNetwork()));

            services.AddAuthentication().AddScheme<AuthenticationSchemeOptions, TestSignIn>(TestSignIn.Scheme, null);
            services.PostConfigure<AuthenticationOptions>(TestSignIn.TakeOver);
        });
    }
```

- **The tests stay away from real servers.** The settings of the fixture win over `appsettings.json`. If a connection string is left that nobody replaced, `NoNetwork.Check` names it and stops the start. `WithDatabaseAsync` refuses a database that the tests didn't create. Without this, a wrong name in the first line would be enough to delete a real one.
- **`TakeOver` makes the test sign-in the only one.** Without it, every test would fail in an application that checks tokens or Windows accounts.

## A background job

`ReminderRunTests.cs` calls the class that does the work, not the timer that starts it every hour:

```csharp
    [Fact]
    public async Task DRAFT_MAIL_03_OneFailedEmailDoesNotStopTheOthers()
    {
        var failing = await AddDraftAsync("failing@test.example", TimeSpan.FromDays(8));
        var due = await AddDraftAsync("due@test.example", TimeSpan.FromDays(7));
        var early = await AddDraftAsync("early@test.example", TimeSpan.FromDays(6));
        api.Mailer.FailFor(failing.OwnerEmail);

        await using var scope = api.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<ReminderRun>().RunAsync(Stop);

        Assert.Equal(["Your draft is waiting"], api.Mailer.SentTo(due.OwnerEmail));
        Assert.Empty(api.Mailer.SentTo(early.OwnerEmail));

        // Only the draft whose email was sent is marked. The next run tries the failed one again.
        var reminded = await api.WithDatabaseAsync(db =>
            db.Drafts.Where(draft => draft.RemindedAt != null).Select(draft => draft.Id).ToListAsync(Stop));
        Assert.Equal([due.Id], reminded);
    }
```

## Run

```sh
dotnet test --project tests/Drafts.IntegrationTests --filter-class "*.DraftApiTests"
```

On VSTest: `dotnet test tests/Drafts.IntegrationTests --filter "FullyQualifiedName~DraftApiTests"`. The whole project, 11 tests with the start of the database, takes about 4 seconds.

**On xUnit v2,** three things are different:

- The fixture's `InitializeAsync` returns `Task`, and it needs `Task IAsyncLifetime.DisposeAsync() => DisposeAsync().AsTask();`.
- There is no `AssemblyFixture`. Add `[CollectionDefinition("api")] public sealed class ApiCollection : ICollectionFixture<ApiFixture>;` and put `[Collection("api")]` on each test class.
- There is no `TestContext.Current`. Use `CancellationToken.None`.

## Check that the tests work

Each of these faults made the named test fail:

| Fault in the API | Failing test and message |
|---|---|
| Refuses 100 | `DRAFT_API_01`, only for 100: expected OK, actual BadRequest |
| Answers 400 but stores the quantity anyway | `DRAFT_API_01`, for 0 and 101: expected 10, actual 0 and 101 |
| Answers 409 but stores the change anyway | `DRAFT_API_02`: expected (11, 2), actual (12, 3) |
| Ignores the version | `DRAFT_API_02`: expected Conflict, actual OK. `DRAFT_API_04`: expected 1, actual 10 |
| Uses another error code | `DRAFT_API_02`: expected "version_conflict", actual "conflict" |
| Lets every signed-in user save | `DRAFT_API_03`, only for the reader: expected (OK, Forbidden), actual (OK, OK) |

Only the lines that read the stored draft catch the second and the third fault.
