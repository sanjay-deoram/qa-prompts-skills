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

    [Fact]
    public async Task DRAFT_API_05_CreatesDraftForSignedInUser()
    {
        using var editor = api.SignInAs("editor");

        using var refused = await editor.PostAsJsonAsync("/api/drafts", new { quantity = 0 }, Stop);
        Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);

        using var created = await editor.PostAsJsonAsync("/api/drafts", new { quantity = 5 }, Stop);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var answer = await created.Content.ReadFromJsonAsync<DraftView>(Stop);
        var stored = await ReadAsync(answer!.Id);
        Assert.Equal((5, "editor@test.example"), (stored.Quantity, stored.OwnerEmail));
    }

    private async Task<Draft> AddDraftAsync(int quantity)
    {
        var draft = new Draft { OwnerEmail = "owner@test.example", Quantity = quantity };
        await api.WithDatabaseAsync(db => { db.Add(draft); return db.SaveChangesAsync(Stop); });
        return draft;
    }

    private Task<Draft> ReadAsync(Guid id) =>
        api.WithDatabaseAsync(db => db.Drafts.AsNoTracking().SingleAsync(draft => draft.Id == id, Stop));
}
