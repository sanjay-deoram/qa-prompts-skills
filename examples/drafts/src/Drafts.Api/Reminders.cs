using Drafts.Domain;
using Microsoft.EntityFrameworkCore;

namespace Drafts.Api;

/// <summary>Sends email through the mail service of the company.</summary>
public sealed class HttpMailer(HttpClient http) : IMailer
{
    public async Task SendAsync(string to, string subject, CancellationToken stop = default) =>
        (await http.PostAsJsonAsync("messages", new { to, subject }, stop)).EnsureSuccessStatusCode();
}

/// <summary>One run of the reminder job over all stored drafts.</summary>
public sealed class ReminderRun(DraftsDb db, DraftReminder reminder, TimeProvider clock, ILogger<ReminderRun> log)
{
    public async Task RunAsync(CancellationToken stop)
    {
        var due = clock.GetUtcNow() - DraftReminder.Delay;
        foreach (var draft in await db.Drafts.Where(d => d.RemindedAt == null && d.SavedAt <= due).ToListAsync(stop))
        {
            try
            {
                await reminder.RemindAsync(draft, stop);
                await db.SaveChangesAsync(stop);
            }
            catch (HttpRequestException error)
            {
                // One failed email must not stop the others. The next run tries this draft again.
                log.LogWarning(error, "The reminder for draft {Draft} wasn't sent", draft.Id);
            }
        }
    }
}

public sealed class ReminderJob(IServiceScopeFactory scopes) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        while (await timer.WaitForNextTickAsync(stop))
        {
            await using var scope = scopes.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<ReminderRun>().RunAsync(stop);
        }
    }
}
