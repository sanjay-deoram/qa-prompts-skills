__Usings__using __App__.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions; // RemoveAll
using Microsoft.Extensions.Hosting;

// All test classes share one running API. That is fast, and it works because every test creates its own data.
[assembly: AssemblyFixture(typeof(ApiFixture))]

namespace __App__.IntegrationTests.Infrastructure;

/// <summary>
/// The real API in memory, with a new database. Take it as a constructor parameter to share it with the other
/// classes. A class that needs a database for itself declares IClassFixture&lt;ApiFixture&gt; and gets its own copy.
/// </summary>
public sealed class ApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    private string? connectionString;

    public async ValueTask InitializeAsync()
    {
        connectionString = await DatabaseServer.NameNewDatabaseAsync();
        // The migrations create the database, so every run tests them too.
        await WithDatabaseAsync(db => db.Database.MigrateAsync());
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing"); // Not Development, so no test reads the settings of a developer.
        var settings = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase)
        {
            ["__Connection__"] = connectionString,
__Settings__            // CHANGE: a made-up value for everything else that the application needs to start, such as
            // ["Mail:Url"] = "http://mail.invalid/",
            ["Logging:LogLevel:Default"] = "Warning", // A failed test then prints its cause, not every query.
            // Before EF Core creates a database, it looks for it and logs a failure. That one is expected.
            ["Logging:LogLevel:Microsoft.EntityFrameworkCore.Database.Connection"] = "None",
        };
        // UseSetting is early enough for a Program.cs that reads its settings at once. With Host.CreateDefaultBuilder, as in
        // older applications, appsettings.json comes after it and would lead to the real database. So add them last, too.
        foreach (var (name, value) in settings) builder.UseSetting(name, value);
        builder.ConfigureAppConfiguration(files => files.AddInMemoryCollection(settings));
        builder.ConfigureServices((host, _) => NoNetwork.Check(host.Configuration, settings));

        builder.ConfigureTestServices(services =>
        {
            // Background jobs would change data while a test runs. Start one in the test that needs it.
            foreach (var job in services.Where(IsJobOfTheApplication).ToList()) services.Remove(job);

            // CHANGE: replace each service outside your application, such as email or payment:
            // services.RemoveAll<IMailer>();
            // services.AddSingleton<IMailer>(Mailer);

            // A forgotten replacement fails here instead of reaching a real service.
            services.ConfigureHttpClientDefaults(http => http.ConfigurePrimaryHttpMessageHandler(() => new NoNetwork()));

            services.AddAuthentication().AddScheme<AuthenticationSchemeOptions, TestSignIn>(TestSignIn.Scheme, null);
            services.PostConfigure<AuthenticationOptions>(TestSignIn.TakeOver);
        });
    }

    // Everything except the parts of ASP.NET Core itself, so also the jobs of libraries such as Hangfire.
    private static bool IsJobOfTheApplication(ServiceDescriptor service) =>
        service.ServiceType == typeof(IHostedService)
        && (service.ImplementationType ?? service.ImplementationFactory?.Method.ReturnType)?.FullName?.StartsWith("Microsoft.", StringComparison.Ordinal) != true;

    /// <summary>A client that is signed in with this role. Without a role, nobody is signed in.</summary>
    public HttpClient SignInAs(string? role)
    {
        var client = CreateClient(new() { AllowAutoRedirect = false });
        if (role is not null) client.DefaultRequestHeaders.Add(TestSignIn.Header, role);
        return client;
    }

    /// <summary>Reads or changes stored data through a new DbContext, so it shows what was really stored.</summary>
    public async Task<T> WithDatabaseAsync<T>(Func<__Context__, Task<T>> use)
    {
        await using var scope = Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<__Context__>();
        // The tests change and delete this database, so it must never be a real one.
        var name = db.Database.GetDbConnection().Database;
        if (!name.StartsWith("test_", StringComparison.Ordinal)) throw new InvalidOperationException($"The API uses the database \"{name}\" and not the one of the tests. Correct the settings in ApiFixture.cs.");
        return await use(db);
    }

    public Task WithDatabaseAsync(Func<__Context__, Task> use) =>
        WithDatabaseAsync(async db => { await use(db); return true; });

    public override async ValueTask DisposeAsync()
    {
        // Without a connection string the start failed. Report that error, not a second one from here.
        if (connectionString is not null) await WithDatabaseAsync(db => db.Database.EnsureDeletedAsync());
        await base.DisposeAsync();
    }
}
