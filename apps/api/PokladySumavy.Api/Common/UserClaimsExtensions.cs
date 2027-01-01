using System.Security.Claims;

namespace PokladySumavy.Api.Common;

public static class UserClaimsExtensions
{
    public static string? GetUserId(this ClaimsPrincipal user) =>
        user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub");
}
