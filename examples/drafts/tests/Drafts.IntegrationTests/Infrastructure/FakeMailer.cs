using System.Collections.Concurrent;
using Drafts.Domain;

namespace Drafts.IntegrationTests.Infrastructure;

/// <summary>Keeps emails instead of sending them. Tests share it, so look for the address of your own test.</summary>
public sealed class FakeMailer : IMailer
{
    private readonly ConcurrentQueue<(string To, string Subject)> sent = new();
    private readonly ConcurrentDictionary<string, bool> broken = new();

    public void FailFor(string address) => broken[address] = true;

    public IEnumerable<string> SentTo(string address) => sent.Where(mail => mail.To == address).Select(mail => mail.Subject);

    public Task SendAsync(string to, string subject, CancellationToken stop = default)
    {
        if (broken.ContainsKey(to)) throw new HttpRequestException("The mail server is down");
        sent.Enqueue((to, subject));
        return Task.CompletedTask;
    }
}
