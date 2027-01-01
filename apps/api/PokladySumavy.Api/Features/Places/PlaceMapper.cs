using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.External;

namespace PokladySumavy.Api.Features.Places;

public sealed record MediaAttributionDto(
    string ImageUrl,
    string Author,
    string License,
    string SourceUrl);

public sealed record PlaceSummaryDto(
    Guid Id,
    string SlugCs,
    string SlugEn,
    string Kind,
    string Category,
    string NameCs,
    string NameEn,
    string SummaryCs,
    string SummaryEn,
    double Latitude,
    double Longitude,
    int? ElevationM,
    string RegionArea,
    string? WebsiteUrl,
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
    string NameCs,
    string NameEn,
    string SummaryCs,
    string SummaryEn,
    string HistoryCs,
    string HistoryEn,
    double Latitude,
    double Longitude,
    int? ElevationM,
    string? HistoricalEra,
    int? YearFounded,
    string RegionArea,
    string? WikidataQid,
    string? WikidataUrl,
    string? OsmId,
    string? WebsiteUrl,
    string? OpeningHours,
    string MapyCzUrl,
    string[] ProductsCs,
    string[] ProductsEn,
    MediaAttributionDto Media,
    IReadOnlyList<PlaceSummaryDto> NearbyProducers,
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
            SummaryCs: place.SummaryCs,
            SummaryEn: place.SummaryEn,
            Latitude: place.Latitude,
            Longitude: place.Longitude,
            ElevationM: place.ElevationM,
            RegionArea: place.RegionArea,
            WebsiteUrl: place.WebsiteUrl,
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
        WeatherForecastDto? weather) =>
        new(
            Id: place.Id,
            SlugCs: place.SlugCs,
            SlugEn: place.SlugEn,
            Kind: place.Kind.ToString().ToLowerInvariant(),
            Category: place.Category,
            NameCs: place.NameCs,
            NameEn: place.NameEn,
            SummaryCs: place.SummaryCs,
            SummaryEn: place.SummaryEn,
            HistoryCs: place.HistoryCs,
            HistoryEn: place.HistoryEn,
            Latitude: place.Latitude,
            Longitude: place.Longitude,
            ElevationM: place.ElevationM,
            HistoricalEra: place.HistoricalEra,
            YearFounded: place.YearFounded,
            RegionArea: place.RegionArea,
            WikidataQid: place.WikidataQid,
            WikidataUrl: string.IsNullOrWhiteSpace(place.WikidataQid)
                ? null
                : $"https://www.wikidata.org/wiki/{place.WikidataQid}",
            OsmId: place.OsmId,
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
            NearbyProducers: nearbyProducers,
            Weather: weather);
}
