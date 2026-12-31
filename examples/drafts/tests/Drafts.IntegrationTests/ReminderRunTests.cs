using Drafts.Api;
using Drafts.Domain;
using Drafts.IntegrationTests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Drafts.IntegrationTests;

/// <summary>A run looks at every stored draft, so this class has a database of its own.</summary>
public sealed class ReminderRunTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static CancellationToken Stop => TestContext.Current.CancellationToken;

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

    private async Task<Draft> AddDraftAsync(string owner, TimeSpan age)
    {
        var now = api.Services.GetRequiredService<TimeProvider>().GetUtcNow();
        var draft = new Draft { OwnerEmail = owner, Quantity = 10, SavedAt = now - age };
        await api.WithDatabaseAsync(db => { db.Add(draft); return db.SaveChangesAsync(Stop); });
        return draft;
    }
}
