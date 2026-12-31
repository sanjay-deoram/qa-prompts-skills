using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace __App__.IntegrationTests.Infrastructure;

/// <summary>Replaces only the sign-in. The permission rules of the API still decide.</summary>
internal sealed class TestSignIn(
    IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public new const string Scheme = "Test";
    public const string Header = "Test-Role";

    /// <summary>Also replaces the checks of tokens and Windows accounts, because a permission rule can ask for them by name.</summary>
    public static void TakeOver(AuthenticationOptions options)
    {
        options.DefaultAuthenticateScheme = options.DefaultChallengeScheme = options.DefaultForbidScheme = Scheme;
        foreach (var scheme in options.Schemes.Where(scheme => scheme.HandlerType?.Name is "JwtBearerHandler" or "NegotiateHandler"))
        {
            scheme.HandlerType = typeof(TestSignIn);
        }
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue(Header, out var role)) return Task.FromResult(AuthenticateResult.NoResult());

        // CHANGE: the claims that your application reads
        var user = new ClaimsIdentity(
            [new(ClaimTypes.Role, role.ToString()), new(ClaimTypes.Email, $"{role}@test.example")], Scheme);
        return Task.FromResult(AuthenticateResult.Success(new(new ClaimsPrincipal(user), Scheme)));
    }
}
