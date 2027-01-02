using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.External;

namespace PokladySumavy.Api.Features.Places;

public sealed record MediaAttributionDto(
    string ImageUrl,
    string Author,
    string License,
    string SourceUrl);

public sealed record GalleryPhotoDto(
    string ImageUrl,
    string ThumbnailUrl,
    string Caption,
    string Author,
    string License,
    string SourceUrl,
    string SourceLabel);

public sealed record RelatedPersonDto(
    string WikidataQid,
    string NameCs,
    string NameEn,
    string RelationCs,
    string RelationEn,
    string? DescriptionCs,
    string? DescriptionEn,
    string? ImageUrl,
    string? WikipediaUrl,
    int? BirthYear,
    int? DeathYear);

public sealed record TimelineEventDto(
    string YearLabel,
    string TitleCs,
    string TitleEn,
    string? DetailCs = null,
    string? DetailEn = null);

public sealed record SemanticRelationDto(
    string RelationType,
    string RelationReasonCs,
    string RelationReasonEn,
    string SlugCs,
    string SlugEn,
    string NameCs,
    string NameEn,
    string? NameDe,
    string Category,
    string Kind,
    int? Year,
    double? DistanceKm);

public sealed record SemanticFactDto(
    string LabelCs,
    string LabelEn,
    string ValueCs,
    string ValueEn,
    string? SourceUrl = null);

public sealed record PlaceSummaryDto(
    Guid Id,
    string SlugCs,
    string SlugEn,
    string Kind,
    string Category,
    string NameCs,
    string NameEn,
    string? NameDe,
    string SummaryCs,
    string SummaryEn,
    double Latitude,
    double Longitude,
    int? ElevationM,
    string RegionArea,
    string? Municipality,
    int? YearFounded,
    int? YearDissolved,
    string? WebsiteUrl,
    string? OpeningHours,
    string MapyCzUrl,
    string[] ProductsCs,
    string[] ProductsEn,
    MediaAttributionDto Media,
    double? DistanceKm = null);

public sealed record PlaceDetailDto(
    Guid Id,
    string SlugCs,
    string SlugEn,
    string Kind,
    string Category,
    string? Subcategory,
    string NameCs,
    string NameEn,
    string? NameDe,
    string SummaryCs,
    string SummaryEn,
    string HistoryCs,
    string HistoryEn,
    double Latitude,
    double Longitude,
    int? ElevationM,
    string? HistoricalEra,
    int? YearFounded,
    int? YearDissolved,
    string? VanishedReasonCs,
    string? VanishedReasonEn,
    string RegionArea,
    string? Municipality,
    string? WikidataQid,
    string? WikidataUrl,
    string? NpuId,
    string? NpuUrl,
    string? WikipediaCsUrl,
    string? WikipediaEnUrl,
    string? OsmId,
    string? WebsiteUrl,
    string? OpeningHours,
    string? Phone,
    string MapyCzUrl,
    string[] ProductsCs,
    string[] ProductsEn,
    MediaAttributionDto Media,
    IReadOnlyList<GalleryPhotoDto> Gallery,
    IReadOnlyList<RelatedPersonDto> RelatedPeople,
    IReadOnlyList<TimelineEventDto> Timeline,
    IReadOnlyList<PlaceSummaryDto> NearbyProducers,
    IReadOnlyList<SemanticRelationDto> SemanticRelations,
    IReadOnlyList<SemanticFactDto> SemanticFacts,
    WeatherForecastDto? Weather);

public static class PlaceMapper
{
    public static PlaceSummaryDto ToSummary(Place place, double? distanceKm = null) =>
        new(
            Id: place.Id,
            SlugCs: place.SlugCs,
            SlugEn: place.SlugEn,
            Kind: place.Kind.ToString().ToLowerInvariant(),
            Category: place.Category,
            NameCs: place.NameCs,
            NameEn: place.NameEn,
            NameDe: place.NameDe,
            SummaryCs: place.SummaryCs,
            SummaryEn: place.SummaryEn,
            Latitude: place.Latitude,
            Longitude: place.Longitude,
            ElevationM: place.ElevationM,
            RegionArea: place.RegionArea,
            Municipality: place.Municipality,
            YearFounded: place.YearFounded,
            YearDissolved: place.YearDissolved,
            WebsiteUrl: place.WebsiteUrl,
            OpeningHours: place.OpeningHours,
            MapyCzUrl: GeoMath.BuildMapyCzDeepLink(place.Latitude, place.Longitude, place.NameCs),
            ProductsCs: place.ProductsCs,
            ProductsEn: place.ProductsEn,
            Media: new MediaAttributionDto(
                place.ImageUrl,
                place.ImageAuthor,
                place.ImageLicense,
                place.ImageSourceUrl),
            DistanceKm: distanceKm);

    public static PlaceDetailDto ToDetail(
        Place place,
        IReadOnlyList<PlaceSummaryDto> nearbyProducers,
        IReadOnlyList<SemanticRelationDto> semanticRelations,
        IReadOnlyList<SemanticFactDto> semanticFacts,
        IReadOnlyList<GalleryPhotoDto> gallery,
        IReadOnlyList<RelatedPersonDto> relatedPeople,
        IReadOnlyList<TimelineEventDto> timeline,
        WeatherForecastDto? weather,
        string? historyCsOverride = null,
        string? historyEnOverride = null,
        string? imageUrlOverride = null,
        string? imageSourceUrlOverride = null,
        string? vanishedReasonCs = null,
        string? vanishedReasonEn = null) =>
        new(
            Id: place.Id,
            SlugCs: place.SlugCs,
            SlugEn: place.SlugEn,
            Kind: place.Kind.ToString().ToLowerInvariant(),
            Category: place.Category,
            Subcategory: place.Subcategory,
            NameCs: place.NameCs,
            NameEn: place.NameEn,
            NameDe: place.NameDe,
            SummaryCs: place.SummaryCs,
            SummaryEn: place.SummaryEn,
            HistoryCs: !string.IsNullOrWhiteSpace(place.HistoryCs) ? place.HistoryCs : (historyCsOverride ?? string.Empty),
            HistoryEn: !string.IsNullOrWhiteSpace(place.HistoryEn) ? place.HistoryEn : (historyEnOverride ?? string.Empty),
            Latitude: place.Latitude,
            Longitude: place.Longitude,
            ElevationM: place.ElevationM,
            HistoricalEra: place.HistoricalEra,
            YearFounded: place.YearFounded,
            YearDissolved: place.YearDissolved,
            VanishedReasonCs: vanishedReasonCs,
            VanishedReasonEn: vanishedReasonEn,
            RegionArea: place.RegionArea,
            Municipality: place.Municipality,
            WikidataQid: place.WikidataQid,
            WikidataUrl: string.IsNullOrWhiteSpace(place.WikidataQid)
                ? null
                : $"https://www.wikidata.org/wiki/{place.WikidataQid}",
            NpuId: place.NpuId,
            NpuUrl: string.IsNullOrWhiteSpace(place.NpuId)
                ? null
                : $"https://pamatkovykatalog.cz/uskp/podle-relevance/1/seznam?hledej={Uri.EscapeDataString(place.NpuId)}",
            WikipediaCsUrl: place.WikipediaCsUrl,
            WikipediaEnUrl: place.WikipediaEnUrl,
            OsmId: place.OsmId,
            WebsiteUrl: place.WebsiteUrl,
            OpeningHours: place.OpeningHours,
            Phone: place.Phone,
            MapyCzUrl: GeoMath.BuildMapyCzDeepLink(place.Latitude, place.Longitude, place.NameCs),
            ProductsCs: place.ProductsCs,
            ProductsEn: place.ProductsEn,
            Media: new MediaAttributionDto(
                !string.IsNullOrWhiteSpace(place.ImageUrl) ? place.ImageUrl : (imageUrlOverride ?? string.Empty),
                place.ImageAuthor,
                place.ImageLicense,
                !string.IsNullOrWhiteSpace(place.ImageSourceUrl)
                    ? place.ImageSourceUrl
                    : (imageSourceUrlOverride ?? string.Empty)),
            Gallery: gallery,
            RelatedPeople: relatedPeople,
            Timeline: timeline,
            NearbyProducers: nearbyProducers,
            SemanticRelations: semanticRelations,
            SemanticFacts: semanticFacts,
            Weather: weather);
}
