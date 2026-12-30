# Example: an outdated save and a read-only user, in C#

Checked with xUnit 4.0.4 (the v3 package) and xUnit 2.9.3, on .NET 10 and .NET 11.

The requirements:

- `PUT /api/drafts/{id}` takes a quantity and the version the user started from. If the stored version is newer, the API answers 409 with `{"code":"version_conflict"}` and stores nothing.
- Only editors can save. Readers get 403.

```text
/qa-api Test saving a draft in our C# project.
A save based on an old version must return 409 and must not change the stored draft.
A read-only user must get 403.
```

## The tests

`DraftApiTests.cs`:

```csharp
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

public sealed class DraftApiTests(DraftApi api) : IClassFixture<DraftApi>
{
    private static CancellationToken Stop => TestContext.Current.CancellationToken;

    [Fact]
    public async Task DRAFT_API_02_RefusesSaveBasedOnOldVersion()
    {
        var id = await api.AddDraftAsync(quantity: 10, version: 7);
        using var first = api.SignInAs("editor");
        using var second = api.SignInAs("editor");

        using var accepted = await first.PutAsJsonAsync($"/api/drafts/{id}", new { quantity = 11, version = 7 }, Stop);
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);

        using var refused = await second.PutAsJsonAsync($"/api/drafts/{id}", new { quantity = 12, version = 7 }, Stop);
        Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);
        var error = await refused.Content.ReadFromJsonAsync<JsonElement>(Stop);
        Assert.Equal("version_conflict", error.GetProperty("code").GetString());

        Assert.Equal((11, 8), await api.ReadStoredAsync(id));
    }

    [Fact]
    public async Task DRAFT_API_03_RefusesSaveByReader()
    {
        var id = await api.AddDraftAsync(quantity: 10, version: 7);
        using var reader = api.SignInAs("reader");

        using var read = await reader.GetAsync($"/api/drafts/{id}", Stop);
        Assert.Equal(HttpStatusCode.OK, read.StatusCode);

        using var refused = await reader.PutAsJsonAsync($"/api/drafts/{id}", new { quantity = 11, version = 7 }, Stop);
        Assert.Equal(HttpStatusCode.Forbidden, refused.StatusCode);

        Assert.Equal((10, 7), await api.ReadStoredAsync(id));
    }
}
```

## The test host

`DraftApi.cs` starts the real API in memory. It replaces two things: the database address and the sign-in.

```csharp
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

/// <summary>Runs the real API in memory with its own database file and a test sign-in.</summary>
public sealed class DraftApi : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string databaseFile = Path.Combine(Path.GetTempPath(), $"drafts-{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Drafts", $"Data Source={databaseFile};Pooling=False");
        builder.ConfigureTestServices(services => services
            .AddAuthentication("Test")
            .AddScheme<AuthenticationSchemeOptions, TestSignIn>("Test", null));
    }

    public async ValueTask InitializeAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        // If the application uses migrations, call MigrateAsync() here instead.
        await scope.ServiceProvider.GetRequiredService<DraftDb>().Database.EnsureCreatedAsync();
    }

    public HttpClient SignInAs(string role)
    {
        var client = CreateClient(new() { AllowAutoRedirect = false });
        client.DefaultRequestHeaders.Add("Test-Role", role);
        return client;
    }

    public async Task<string> AddDraftAsync(int quantity, int version)
    {
        await using var scope = Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DraftDb>();
        var draft = new Draft { Id = Guid.NewGuid().ToString("N"), Quantity = quantity, Version = version };
        db.Add(draft);
        await db.SaveChangesAsync();
        return draft.Id;
    }

    /// <summary>Reads through a new DbContext, so it returns what was stored and not what is in memory.</summary>
    public async Task<(int Quantity, int Version)> ReadStoredAsync(string id)
    {
        await using var scope = Services.CreateAsyncScope();
        var draft = await scope.ServiceProvider.GetRequiredService<DraftDb>().Drafts.SingleAsync(d => d.Id == id);
        return (draft.Quantity, draft.Version);
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        File.Delete(databaseFile);
    }

    /// <summary>Replaces only the sign-in. The API's own permission rules still decide.</summary>
    private sealed class TestSignIn(
        IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Request.Headers.TryGetValue("Test-Role", out var role))
                return Task.FromResult(AuthenticateResult.NoResult());

            var user = new ClaimsIdentity([new Claim(ClaimTypes.Role, role.ToString())], Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(new(new ClaimsPrincipal(user), Scheme.Name)));
        }
    }
}
```

This example application uses SQLite in production too. If yours uses another engine, start that engine with [Testcontainers](https://dotnet.testcontainers.org/) in `InitializeAsync` and pass its connection string to `UseSetting`.

On xUnit v2:

- `InitializeAsync` returns `Task`.
- Add `Task IAsyncLifetime.DisposeAsync() => DisposeAsync().AsTask();` to `DraftApi`.
- `TestContext.Current` doesn't exist. Use the project's own timeout or `CancellationToken.None`.

<details>
<summary>The application under test</summary>

It needs the packages `Microsoft.EntityFrameworkCore.Sqlite` and `Microsoft.AspNetCore.Authentication.JwtBearer`. The test project needs `Microsoft.AspNetCore.Mvc.Testing`.

```csharp
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<DraftDb>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Drafts")));
builder.Services.AddAuthentication().AddJwtBearer();
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("edit drafts", policy => policy.RequireRole("editor"));

var app = builder.Build();

app.MapGet("/api/drafts/{id}", async (string id, DraftDb db) =>
    await db.Drafts.FindAsync(id) is { } draft ? Results.Ok(draft) : Results.NotFound())
    .RequireAuthorization();

app.MapPut("/api/drafts/{id}", async (string id, SaveDraft save, DraftDb db) =>
{
    if (!QuantityPolicy.IsValid(save.Quantity)) return Results.BadRequest(new { code = "invalid_quantity" });

    var changed = await db.Drafts
        .Where(draft => draft.Id == id && draft.Version == save.Version)
        .ExecuteUpdateAsync(update => update
            .SetProperty(draft => draft.Quantity, save.Quantity)
            .SetProperty(draft => draft.Version, draft => draft.Version + 1));

    return changed == 1
        ? Results.Ok(await db.Drafts.FindAsync(id))
        : Results.Conflict(new { code = "version_conflict" });
}).RequireAuthorization("edit drafts");

app.Run();

public static class QuantityPolicy
{
    public static bool IsValid(int quantity) => quantity is >= 1 and <= 100;
}

public record SaveDraft(int Quantity, int Version);

public class Draft
{
    public required string Id { get; init; }
    public int Quantity { get; set; }
    public int Version { get; set; }
}

public class DraftDb(DbContextOptions<DraftDb> options) : DbContext(options)
{
    public DbSet<Draft> Drafts => Set<Draft>();
}
```

</details>

## Run

Use the column that matches the project. `dotnet-test-runner` explains how to find out.

| | Microsoft.Testing.Platform (`global.json` has `test.runner`) | VSTest |
|---|---|---|
| All tests | `dotnet test --project tests/Drafts.Tests` | `dotnet test tests/Drafts.Tests` |
| One class | add `--filter-class DraftApiTests` | add `--filter "FullyQualifiedName~DraftApiTests"` |
| One case ID | add `--filter-method "*DRAFT_API_02*"` | add `--filter "FullyQualifiedName~DRAFT_API_02"` |
| TRX report | add `--results-directory reports --report-xunit-trx --report-xunit-trx-filename dotnet.trx` | add `--results-directory reports --logger "trx;LogFileName=dotnet.trx"` |
| Fail when nothing ran | built in | add `-- RunConfiguration.TreatNoTestsAsError=true` at the end |

If the class is in a namespace, use its full name or `"*.DraftApiTests"` with `--filter-class`.

Expect two passed tests.

## Check that the tests work

Each of these faults made the named test fail:

| Fault in the API | Failing test and message |
|---|---|
| Answers 409 but stores the new value anyway | `DRAFT_API_02`: expected (11, 8), actual (12, 9) |
| Ignores the version | `DRAFT_API_02`: expected Conflict, actual OK |
| Uses another error code | `DRAFT_API_02`: expected "version_conflict", actual "conflict" |
| Lets any signed-in user save | `DRAFT_API_03`: expected Forbidden, actual OK |

Only the last line of `DRAFT_API_02`, which reads the stored draft, catches the first fault.
