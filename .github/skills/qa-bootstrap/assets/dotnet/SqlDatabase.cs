using System.Text.RegularExpressions;
using __Namespace__;

namespace __App__.IntegrationTests.Infrastructure;

/// <summary>Creates a database with the application's own SQL files, and removes it.</summary>
internal static class SqlDatabase
{
    /// <summary>Runs the SQL files of a folder of this repository, in the order of their names.</summary>
    public static async Task CreateAsync(string connectionString, string folder)
    {
        await RunAsync(ServerOf(connectionString), $"create database {NameOf(connectionString)}");
        foreach (var file in Directory.GetFiles(Path.Combine(Repository(), folder), "*.sql", SearchOption.AllDirectories).Order(StringComparer.Ordinal))
        {
            // GO ends a part of a script in Microsoft's tools. The server doesn't know it.
            foreach (var part in Regex.Split(await File.ReadAllTextAsync(file), @"^[ \t]*GO[ \t]*\r?$", RegexOptions.Multiline | RegexOptions.IgnoreCase))
            {
                if (string.IsNullOrWhiteSpace(part)) continue;
                try { await RunAsync(connectionString, part); }
                catch (__Driver__Exception error) { throw new InvalidOperationException($"{file} failed: {error.Message}", error); }
            }
        }
    }

    public static Task DropAsync(string connectionString) =>
        RunAsync(ServerOf(connectionString), $"__Drop__");

    private static async Task RunAsync(string connectionString, string sql)
    {
        await using var connection = new __Driver__Connection(connectionString);
        await connection.OpenAsync();
        await using var command = connection.CreateCommand();
        command.CommandText = sql;
        await command.ExecuteNonQueryAsync();
    }

    private static string NameOf(string connectionString) =>
        (string)new __Driver__ConnectionStringBuilder(connectionString)["Database"]!;

    private static string ServerOf(string connectionString) =>
        new __Driver__ConnectionStringBuilder(connectionString) { ["Database"] = "__MainDatabase__" }.ConnectionString;

    private static string Repository()
    {
        var folder = AppContext.BaseDirectory;
        while (!Path.Exists(Path.Combine(folder, ".git")))
        {
            folder = Path.GetDirectoryName(folder) ?? throw new InvalidOperationException("The tests don't run inside the repository.");
        }
        return folder;
    }
}
