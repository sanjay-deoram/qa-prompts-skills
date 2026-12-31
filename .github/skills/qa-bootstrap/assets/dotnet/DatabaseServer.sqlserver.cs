using __Namespace__;
using Microsoft.Extensions.Logging.Abstractions;
using Testcontainers.MsSql;

namespace __App__.IntegrationTests.Infrastructure;

/// <summary>
/// One database server for the whole test run. It is a container, unless TEST_DATABASE holds the
/// connection string of a server that the tests may use. Testcontainers removes the container by itself.
/// </summary>
internal static class DatabaseServer
{
    private static readonly Lazy<Task<string>> Server = new(StartAsync);

    /// <summary>Returns the connection string of a database that doesn't exist yet and has a name of its own.</summary>
    public static async Task<string> NameNewDatabaseAsync() =>
        new SqlConnectionStringBuilder(await Server.Value) { InitialCatalog = $"test_{Guid.NewGuid():N}" }.ConnectionString;

    private static async Task<string> StartAsync()
    {
        if (Environment.GetEnvironmentVariable("TEST_DATABASE") is { Length: > 0 } server) return server;

        var container = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2025-CU11-ubuntu-24.04")
            .WithLogger(NullLogger.Instance) // Otherwise the first failed test prints how the container started.
            .Build();
        await container.StartAsync();
        return container.GetConnectionString();
    }
}
