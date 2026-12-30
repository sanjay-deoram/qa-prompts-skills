# Example: an email service and a clock in C#

Checked with NSubstitute 6.2 and Moq 4.21: with xUnit 4.0.4 (the v3 package) on .NET 10 and .NET 11, and with xUnit 2.9.3 on VSTest.

The requirement: the owner of a draft gets one reminder when it hasn't been saved for seven days. If the mail server fails, the next run tries again.

```text
/qa-mock Test DraftReminder in our C# project. The owner gets one email after seven days.
If the mail server fails, the next run tries again.
```

`DraftReminder.cs` is the code under test:

```csharp
public interface IMailer
{
    Task SendAsync(string to, string subject);
}

public sealed class Draft
{
    public required string OwnerEmail { get; init; }
    public required DateTimeOffset SavedAt { get; init; }
    public DateTimeOffset? RemindedAt { get; set; }
}

/// <summary>A nightly job calls this for every draft.</summary>
public sealed class DraftReminder(IMailer mailer, TimeProvider clock)
{
    public async Task RemindAsync(Draft draft)
    {
        var now = clock.GetUtcNow();
        if (draft.RemindedAt is not null || now - draft.SavedAt < TimeSpan.FromDays(7)) return;

        await mailer.SendAsync(draft.OwnerEmail, "Your draft is waiting");
        draft.RemindedAt = now;
    }
}
```

Both things from outside, the mail service and the clock, are passed in. So the test can replace them, and nobody has to wait seven days.

## The tests

`DraftReminderTests.cs`:

```csharp
using Microsoft.Extensions.Time.Testing;
using NSubstitute;
using Xunit;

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

    [Fact]
    public async Task DRAFT_MAIL_01_RemindsOwnerOnceAfterSevenDays()
    {
        clock.Advance(TimeSpan.FromDays(7) - TimeSpan.FromSeconds(1));
        await reminder.RemindAsync(draft);
        Assert.Empty(mailer.ReceivedCalls());

        clock.Advance(TimeSpan.FromSeconds(1));
        await reminder.RemindAsync(draft);
        await mailer.Received(1).SendAsync("owner@test.example", "Your draft is waiting");

        clock.Advance(TimeSpan.FromDays(1));
        await reminder.RemindAsync(draft);
        Assert.Single(mailer.ReceivedCalls());
    }

    [Fact]
    public async Task DRAFT_MAIL_02_TriesAgainAfterMailServerFailed()
    {
        clock.Advance(TimeSpan.FromDays(7));
        mailer.SendAsync("owner@test.example", "Your draft is waiting")
            .Returns(Task.FromException(new IOException("The mail server is down")), Task.CompletedTask);

        await Assert.ThrowsAsync<IOException>(() => reminder.RemindAsync(draft));
        await reminder.RemindAsync(draft);

        await mailer.Received(2).SendAsync("owner@test.example", "Your draft is waiting");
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
dotnet test --project tests/Drafts.Tests --filter-class DraftReminderTests
```

On VSTest: `dotnet test tests/Drafts.Tests --filter "FullyQualifiedName~DraftReminderTests"`.

Expect two passed tests.

## Check that the tests work

Each of these faults made the named test fail, with both libraries:

| Fault | Failing test |
|---|---|
| The reminder is sent after six days | `DRAFT_MAIL_01` |
| The reminder is sent only after more than seven days | `DRAFT_MAIL_01`, `DRAFT_MAIL_02` |
| The draft is never marked, so the owner gets an email every day | `DRAFT_MAIL_01` |
| The draft is marked before the email is sent, so a failure means no reminder at all | `DRAFT_MAIL_02` |
| The email goes to the wrong person | `DRAFT_MAIL_01`, `DRAFT_MAIL_02` |

**Not shown:** that an email really arrives. That needs one test with the real mail service of a test environment.
