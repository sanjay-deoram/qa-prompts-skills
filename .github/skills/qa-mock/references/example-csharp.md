# Example: an email service and a clock in C#

Checked with NSubstitute 6.2 and xUnit 4.0.4 (the v3 packages) on .NET 10. The files are in `examples/drafts` in this kit's repository.

The requirement: the owner of a draft gets one reminder when it hasn't been saved for seven days. If the mail server fails, the next run tries again.

```text
/qa-mock Test DraftReminder. The owner gets one email after seven days.
If the mail server fails, the next run tries again.
```

`src/Drafts.Domain/DraftReminder.cs` is the code under test:

```csharp
namespace Drafts.Domain;

public interface IMailer
{
    Task SendAsync(string to, string subject, CancellationToken stop = default);
}

/// <summary>Reminds the owner once when a draft hasn't been saved for seven days.</summary>
public sealed class DraftReminder(IMailer mailer, TimeProvider clock)
{
    public static readonly TimeSpan Delay = TimeSpan.FromDays(7);

    public async Task RemindAsync(Draft draft, CancellationToken stop = default)
    {
        var now = clock.GetUtcNow();
        if (draft.RemindedAt is not null || now - draft.SavedAt < Delay) return;

        await mailer.SendAsync(draft.OwnerEmail, "Your draft is waiting", stop);
        draft.RemindedAt = now;
    }
}
```

Both things from outside, the mail service and the clock, are passed in. So the test can replace them, and nobody has to wait seven days.

## The tests

`tests/Drafts.UnitTests/DraftReminderTests.cs`:

```csharp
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
```

The first test stops one second before the seven days are over and checks that no email was sent. It also runs once more on the next day, because a job that sends a second email is the mistake that people notice.

`FakeTimeProvider` is in the package `Microsoft.Extensions.TimeProvider.Testing`.

## The same with Moq

If the project uses Moq, keep it. These lines are different:

| | NSubstitute | Moq |
|---|---|---|
| Create it | `IMailer mailer = Substitute.For<IMailer>();` | `Mock<IMailer> mailer = new();` |
| Pass it in | `mailer` | `mailer.Object` |
| Nothing was sent | `Assert.Empty(mailer.ReceivedCalls())` | `mailer.VerifyNoOtherCalls()` |
| Sent once | `await mailer.Received(1).SendAsync(…)` | `mailer.Verify(m => m.SendAsync(…), Times.Once)` |
| Fail once, then succeed | `.Returns(Task.FromException(…), Task.CompletedTask)` | `SetupSequence(…).ThrowsAsync(…).Returns(Task.CompletedTask)` |

## Run

```sh
dotnet test --project tests/Drafts.UnitTests --filter-class "*.DraftReminderTests"
```

On VSTest: `dotnet test tests/Drafts.UnitTests --filter "FullyQualifiedName~DraftReminderTests"`.

## Check that the tests work

Each of these faults made the named test fail:

| Fault | Failing test |
|---|---|
| The reminder is sent after six days | `DRAFT_MAIL_01` |
| The reminder is sent only after more than seven days | `DRAFT_MAIL_01`, `DRAFT_MAIL_02` |
| The draft is never marked, so the owner gets an email every day | `DRAFT_MAIL_01` |
| The draft is marked before the email is sent, so a failure means no reminder at all | `DRAFT_MAIL_02` |
| The email goes to the wrong person | `DRAFT_MAIL_01`, `DRAFT_MAIL_02` |

**Not shown:** that the job calls this class for every draft, and that one failed email doesn't stop the others. `DRAFT_MAIL_03` in `ReminderRunTests.cs` tests that with a real database. That an email really arrives needs the mail service of a test environment.
