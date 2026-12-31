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
