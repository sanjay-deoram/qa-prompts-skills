using Drafts.Api;
using Drafts.Domain;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<DraftsDb>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Drafts")));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddHttpClient<IMailer, HttpMailer>(http => http.BaseAddress = new Uri(builder.Configuration["Mail:Url"]!));
builder.Services.AddScoped<DraftReminder>();
builder.Services.AddScoped<ReminderRun>();
builder.Services.AddHostedService<ReminderJob>();
builder.Services.Configure<AccountOptions>(builder.Configuration);
builder.Services.AddHealthChecks().AddDbContextCheck<DraftsDb>();

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
{
    // This is an API, so it answers with a status instead of sending people to a sign-in page.
    options.Events.OnRedirectToLogin = context => Answer(context.HttpContext, StatusCodes.Status401Unauthorized);
    options.Events.OnRedirectToAccessDenied = context => Answer(context.HttpContext, StatusCodes.Status403Forbidden);
});
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("edit drafts", policy => policy.RequireRole("editor"));

var app = builder.Build();

app.MapHealthChecks("/health");
app.MapGet("/api/version", (IConfiguration configuration) => new { build = configuration["Build"] ?? "local" });
app.MapSession();
app.MapDrafts();

if (args.Contains("--migrate"))
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<DraftsDb>().Database.MigrateAsync();
    return;
}

app.Run();

static Task Answer(HttpContext http, int status)
{
    http.Response.StatusCode = status;
    return Task.CompletedTask;
}
