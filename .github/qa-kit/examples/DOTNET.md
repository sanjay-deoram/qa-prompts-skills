# C# and xUnit

With `qa-dotnet` ask `/qa-xunit Implement boundary tests against the existing quantity policy. Use the installed xUnit major and test platform.` Then `/qa-api Design a contained two-editor stale save test. Identify actual persistence and outbound effects before creating the host.`

The [example contract](SCENARIO.md) uses an integer policy. Fractional JSON belongs in an API binding test. Verify your real type and accepted wire format.

```csharp
using Xunit;

public sealed class QuantityPolicyTests
{
    [Theory]
    [InlineData(0, false)]
    [InlineData(1, true)]
    [InlineData(100, true)]
    [InlineData(101, false)]
    public void Allowed_AtBoundary_ReturnsExpected(int quantity, bool expected)
    {
        Assert.Equal(expected, QuantityPolicy.Allowed(quantity));
    }
}
```

## ASP.NET Core integration with a project-specific fixture

This excerpt deliberately requires a reviewed `IsolatedDraftApi` fixture. Do not substitute a default unguarded application host. Use the actual application namespace. The helpers below describe the required test infrastructure, not library APIs.

- `IsolatedDraftApi` owns a disposable database using the actual provider and an isolated WebApplicationFactory for the real entry point. Use the repository's xUnit lifecycle for initialization and disposal. Start dependencies, verify isolation, configure the host, apply migrations, then create clients. Ensure config is effective before application startup or background work. Reject unapproved endpoints. Keep real authorization policies. Replace unrelated external sinks with observable local fakes. Pin service images through the approved registry.
- `CreateEditor` returns an independently authenticated HttpClient with redirects disabled. Test identities represent distinct synthetic editors in one test tenant. Test-only identities do not verify a live sign-in provider.
- `NewDraftAsync` returns an IAsyncDisposable, owned, uniquely keyed record with a relative Path and no preexisting save events. Dispose deletes only owned data, including on failure. `ReadFreshAsync` uses a new scope and reads the stored values and committed accepted-save outbox rows for that ID. Do not count unrelated audit events.

```csharp
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;

public sealed class DraftApiTests : IClassFixture<IsolatedDraftApi>
{
    private readonly IsolatedDraftApi api;
    public DraftApiTests(IsolatedDraftApi api) => this.api = api;

    [Fact]
    public async Task DRAFT_API_02()
    {
        await using var draft = await api.NewDraftAsync(quantity: 10, version: 7);
        using var a = api.CreateEditor("editor-a");
        using var b = api.CreateEditor("editor-b");
        var first = await a.GetFromJsonAsync<JsonElement>(draft.Path);
        var second = await b.GetFromJsonAsync<JsonElement>(draft.Path);
        Assert.Equal(7, first.GetProperty("version").GetInt32());
        Assert.Equal(7, second.GetProperty("version").GetInt32());

        using var accepted = await a.PutAsJsonAsync(draft.Path,
            new { quantity = 11, version = 7 });
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);
        var saved = await accepted.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(8, saved.GetProperty("version").GetInt32());

        using var stale = await b.PutAsJsonAsync(draft.Path,
            new { quantity = 12, version = 7 });
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        var error = await stale.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("version_conflict", error.GetProperty("code").GetString());

        var actual = await draft.ReadFreshAsync();
        Assert.Equal(11, actual.Quantity);
        Assert.Equal(8, actual.Version);
        Assert.Equal(1, actual.AcceptedSaveCount);
    }
}
```

If events are delivered asynchronously inspect the committed outbox or a controlled drained dispatcher with a bounded completion signal. An immediate empty external queue cannot prove absence. If the repo has no outbox, use its actual authoritative effect.

## Another case for the same fixture

`/qa-api Implement DRAFT_API_03. A read-only identity may GET an existing draft but a valid current-version PUT returns 403. Assert quantity, version and accepted-event count unchanged in a fresh scope. Include an authorized positive control in a separate case. No production edits.`

**Verification.** Check solution filters and project references. Run the targeted project and confirm actual case names in the generated report. For a VSTest example see the [CI guide](../ci/README.md). A stale-write test cannot replace a simultaneous race test. Record both separately.
