namespace PokladySumavy.Api.Common;

public sealed class AtlasOptions
{
    public const string SectionName = "Atlas";

    public double NearbyProducerRadiusKm { get; set; } = 15.0;
    public int MaxNearbyProducers { get; set; } = 6;
    public int MaxGalleryPhotos { get; set; } = 8;
    public int CommonsGeosearchRadiusMeters { get; set; } = 450;
    public int ExternalEnrichmentTimeoutSeconds { get; set; } = 3;
    public int CacheDurationHours { get; set; } = 24;
    public int MinTimelineEvents { get; set; } = 2;
}
