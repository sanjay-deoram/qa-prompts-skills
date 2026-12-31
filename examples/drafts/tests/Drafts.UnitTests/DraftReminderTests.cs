using Drafts.Domain;
using Microsoft.Extensions.Time.Testing;
using NSubstitute;

namespace Drafts.UnitTests;

public sealed class DraftReminderTests
{
    private readonly IMailer mailer = Substitute.For<IMailer>();
    private readonly FakeTimeProvider clock = new(new DateTimeOffset(2026, 3, 1, 9, 0, 0, TimeSpan.Zero));
    private readonly DraftReminder reminder;
    private readonly Draft draft;

    public DraftReminderTests()
    {
        reminder = new DraftReminder(mailer, clock);
        draft = new Draft { OwnerEmail = "owner@test.example", SavedAt = clock.GetUtcNow() };
    }

    private static CancellationToken Stop => TestContext.Current.CancellationToken;

    [Fact]
    public async Task DRAFT_MAIL_01_RemindsOwnerOnceAfterSevenDays()
    {
        clock.Advance(TimeSpan.FromDays(7) - TimeSpan.FromSeconds(1));
        await reminder.RemindAsync(draft, Stop);
        Assert.Empty(mailer.ReceivedCalls());

        clock.Advance(TimeSpan.FromSeconds(1));
        await reminder.RemindAsync(draft, Stop);
        await mailer.Received(1).SendAsync("owner@test.example", "Your draft is waiting", Stop);

        clock.Advance(TimeSpan.FromDays(1));
        await reminder.RemindAsync(draft, Stop);
        Assert.Single(mailer.ReceivedCalls());
    }

    [Fact]
    public async Task DRAFT_MAIL_02_TriesAgainAfterMailServerFailed()
    {
        clock.Advance(TimeSpan.FromDays(7));
        mailer.SendAsync("owner@test.example", "Your draft is waiting", Stop)
            .Returns(Task.FromException(new HttpRequestException("The mail server is down")), Task.CompletedTask);

        await Assert.ThrowsAsync<HttpRequestException>(() => reminder.RemindAsync(draft, Stop));
        await reminder.RemindAsync(draft, Stop);

        await mailer.Received(2).SendAsync("owner@test.example", "Your draft is waiting", Stop);
    }
}
