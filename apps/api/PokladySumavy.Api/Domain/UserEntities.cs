namespace PokladySumavy.Api.Domain;

public sealed class UserFavorite
{
    public string UserId { get; set; } = string.Empty;
    public Guid PlaceId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class UserCheckIn
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public Guid PlaceId { get; set; }
    public DateOnly VisitedOn { get; set; }
    public string? Note { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class UserConsent
{
    public string UserId { get; set; } = string.Empty;
    public string TermsVersion { get; set; } = "1.0";
    public string PrivacyVersion { get; set; } = "1.0";
    public bool AnalyticsAccepted { get; set; }
    public DateTimeOffset ConsentedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class DailyGameScore
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public DateOnly GameDate { get; set; }
    public int TotalScore { get; set; }
    public int RoundsPlayed { get; set; }
    public DateTimeOffset SubmittedAt { get; set; } = DateTimeOffset.UtcNow;
}
