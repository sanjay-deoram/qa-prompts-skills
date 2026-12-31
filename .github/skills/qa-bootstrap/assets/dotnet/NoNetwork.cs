using System.Text.RegularExpressions;
using Microsoft.Extensions.Configuration;

namespace __App__.IntegrationTests.Infrastructure;

/// <summary>Stops every call that would leave this computer.</summary>
internal sealed class NoNetwork : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken stop) =>
        throw new InvalidOperationException($"A test tried to call {request.RequestUri}. Replace that service in ApiFixture.cs.");

    /// <summary>Stops the start of the API if a connection string is left that the tests didn't replace.</summary>
    public static void Check(IConfiguration configuration, IDictionary<string, string?> replaced)
    {
        var left = configuration.AsEnumerable()
            .Where(setting => !string.IsNullOrEmpty(setting.Value) && !replaced.ContainsKey(setting.Key) && setting.Key != "TEST_DATABASE")
            // The name of a setting can say that it is a connection string, or its value can, such as "Server=...".
            .Where(setting => Regex.IsMatch($"{setting.Key}={setting.Value}", @"^ConnectionStrings:|ConnectionString=|[=;]\s*(server|data source|host)\s*=", RegexOptions.IgnoreCase))
            .Select(setting => setting.Key).ToList();
        if (left.Count > 0) throw new InvalidOperationException($"These settings may lead to a real server: {string.Join(", ", left)}. Give each one a made-up value in ApiFixture.cs.");
    }
}
