using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.Extensions.Options;

namespace Drafts.Api;

public sealed record Account(string User, string Password, string Role, string Email);
public sealed record SignIn(string User, string Password);

/// <summary>The made-up accounts of this example. A real application asks an identity provider.</summary>
public sealed class AccountOptions
{
    public List<Account> Accounts { get; init; } = [];
}

public static class SessionEndpoints
{
    public static void MapSession(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/session", async (SignIn signIn, IOptions<AccountOptions> options, HttpContext http) =>
        {
            var account = options.Value.Accounts.Find(a => a.User == signIn.User && a.Password == signIn.Password);
            if (account is null) return Results.Unauthorized();

            var identity = new ClaimsIdentity(
                [new(ClaimTypes.Name, account.User), new(ClaimTypes.Role, account.Role), new(ClaimTypes.Email, account.Email)],
                CookieAuthenticationDefaults.AuthenticationScheme);
            await http.SignInAsync(new ClaimsPrincipal(identity));
            return Results.Ok(new { user = account.User, role = account.Role });
        });

        app.MapGet("/api/session", (ClaimsPrincipal user) =>
            Results.Ok(new { user = user.Identity!.Name, role = user.FindFirstValue(ClaimTypes.Role) }))
            .RequireAuthorization();

        app.MapDelete("/api/session", async (HttpContext http) =>
        {
            await http.SignOutAsync();
            return Results.NoContent();
        });
    }
}
