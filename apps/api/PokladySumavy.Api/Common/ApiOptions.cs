namespace PokladySumavy.Api.Common;

public sealed class AuthOptions
{
    public const string SectionName = "Auth";

    public string ClerkIssuer { get; init; } = string.Empty;
    public string ClerkJwksUri { get; init; } = string.Empty;
    public bool AllowDevelopmentHeaderAuth { get; init; }
}

public sealed class CorsOptions
{
    public const string SectionName = "Cors";

    public string AllowedOrigins { get; init; } = "http://localhost:3000";

    public string[] GetOrigins() =>
        AllowedOrigins
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
