namespace PokladySumavy.Api.Domain;

public enum PlaceKind
{
    Attraction = 0,
    Farm = 1,
    Craft = 2,
}

public sealed class Place
{
    public Guid Id { get; set; }
    public string SlugCs { get; set; } = string.Empty;
    public string SlugEn { get; set; } = string.Empty;
    public PlaceKind Kind { get; set; }
    public string Category { get; set; } = string.Empty;

    public string NameCs { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string? NameDe { get; set; }
    public string SummaryCs { get; set; } = string.Empty;
    public string SummaryEn { get; set; } = string.Empty;
    public string HistoryCs { get; set; } = string.Empty;
    public string HistoryEn { get; set; } = string.Empty;

    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int? ElevationM { get; set; }
    public string? HistoricalEra { get; set; }
    public int? YearFounded { get; set; }
    public int? YearDissolved { get; set; }
    public string RegionArea { get; set; } = "Šumava";
    public string? Municipality { get; set; }

    public string? WikidataQid { get; set; }
    public string? NpuId { get; set; }
    public string? WikipediaCsUrl { get; set; }
    public string? WikipediaEnUrl { get; set; }
    public string? OsmId { get; set; }
    public string? Subcategory { get; set; }
    public string? WebsiteUrl { get; set; }
    public string? OpeningHours { get; set; }
    public string? Phone { get; set; }
    public string[] ProductsCs { get; set; } = [];
    public string[] ProductsEn { get; set; } = [];

    public string ImageUrl { get; set; } = string.Empty;
    public string ImageAuthor { get; set; } = string.Empty;
    public string ImageLicense { get; set; } = string.Empty;
    public string ImageSourceUrl { get; set; } = string.Empty;

    public bool IsGameCandidate { get; set; }
    public string? GameHintCs { get; set; }
    public string? GameHintEn { get; set; }

    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
