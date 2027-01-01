using System.Security.Claims;

namespace PokladySumavy.Api.Common;

public static class UserClaimsExtensions
{
    public static string? GetUserId(this ClaimsPrincipal user, HttpContext? httpContext = null, bool allowDevHeader = false)
    {
        var sub = user.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? user.FindFirstValue("sub");

        if (!string.IsNullOrWhiteSpace(sub))
        {
            return sub;
        }

        if (allowDevHeader && httpContext is not null &&
            httpContext.Request.Headers.TryGetValue("X-Dev-User-Id", out var devUser) &&
            !string.IsNullOrWhiteSpace(devUser))
        {
            return devUser.ToString();
        }

        return null;
    }
}
