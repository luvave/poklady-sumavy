using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.Caching;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Places.ListPlaces;

public sealed record ListPlacesResponse(
    IReadOnlyList<PlaceSummaryDto> Items,
    int TotalCount);

public sealed class ListPlacesEndpoint : IEndpoint
{
    private static readonly TimeSpan _cacheDuration = TimeSpan.FromMinutes(10);

    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/places", async (
            AppDbContext db,
            IAppCache cache,
            string? kind,
            string? category,
            string? q,
            double? nearLat,
            double? nearLon,
            double? radiusKm,
            int? limit,
            int? offset,
            bool? hasImage,
            CancellationToken ct) =>
        {
            var take = Math.Clamp(limit ?? 60, 1, 500);
            var skip = Math.Max(offset ?? 0, 0);
            var normalizedKind = kind?.Trim().ToLowerInvariant() ?? "";
            var normalizedCategory = category?.Trim().ToLowerInvariant() ?? "";
            var normalizedQuery = q?.Trim().ToLowerInvariant() ?? "";
            var onlyWithImage = hasImage == true;

            if (!nearLat.HasValue || !nearLon.HasValue)
            {
                var isCacheable = string.IsNullOrEmpty(normalizedQuery) && skip <= 240 && take <= 100;
                if (isCacheable)
                {
                    var cacheKey = $"places:v3:{normalizedKind}:{normalizedCategory}:{onlyWithImage}:{skip}:{take}";
                    var cached = await cache.GetOrCreateAsync(
                        cacheKey,
                        async token => await QueryNonSpatialAsync(
                            db,
                            normalizedKind,
                            normalizedCategory,
                            normalizedQuery,
                            onlyWithImage,
                            skip,
                            take,
                            token),
                        _cacheDuration,
                        ct);

                    return Results.Ok(cached);
                }

                var uncached = await QueryNonSpatialAsync(
                    db,
                    normalizedKind,
                    normalizedCategory,
                    normalizedQuery,
                    onlyWithImage,
                    skip,
                    take,
                    ct);
                return Results.Ok(uncached);
            }

            var baseQuery = BuildFilteredQuery(db, normalizedKind, normalizedCategory, normalizedQuery, onlyWithImage);
            var maxRadius = radiusKm is > 0 ? radiusKm.Value : 15.0;
            // Bounding-box pre-filter in SQL before exact Haversine distance
            var latDelta = maxRadius / 111.0;
            var lonDelta = maxRadius / (111.0 * Math.Max(Math.Cos(nearLat.Value * Math.PI / 180.0), 0.2));
            var minLat = nearLat.Value - latDelta;
            var maxLat = nearLat.Value + latDelta;
            var minLon = nearLon.Value - lonDelta;
            var maxLon = nearLon.Value + lonDelta;

            var candidates = await baseQuery
                .Where(p => p.Latitude >= minLat && p.Latitude <= maxLat && p.Longitude >= minLon && p.Longitude <= maxLon)
                .ToListAsync(ct);

            var spatial = candidates
                .Select(p => new
                {
                    Place = p,
                    Distance = GeoMath.DistanceKm(nearLat.Value, nearLon.Value, p.Latitude, p.Longitude),
                })
                .Where(x => x.Distance <= maxRadius)
                .OrderBy(x => x.Distance)
                .DistinctBy(x => $"{x.Place.NameCs.Trim().ToLowerInvariant()}|{x.Place.Category}")
                .ToList();

            var totalCount = spatial.Count;
            var items = spatial
                .Skip(skip)
                .Take(take)
                .Select(x => PlaceMapper.ToSummary(x.Place, x.Distance))
                .ToList();

            return Results.Ok(new ListPlacesResponse(items, totalCount));
        })
        .WithName("ListPlaces")
        .WithTags("Places")
        .Produces<ListPlacesResponse>(StatusCodes.Status200OK);
    }

    private static async Task<ListPlacesResponse> QueryNonSpatialAsync(
        AppDbContext db,
        string normalizedKind,
        string normalizedCategory,
        string normalizedQuery,
        bool onlyWithImage,
        int skip,
        int take,
        CancellationToken ct)
    {
        var query = BuildFilteredQuery(db, normalizedKind, normalizedCategory, normalizedQuery, onlyWithImage);

        var allMatching = await query
            .OrderByDescending(p => p.ImageUrl != "")
            .ThenByDescending(p => p.WebsiteUrl != null && p.WebsiteUrl != "")
            .ThenByDescending(p => p.HistoryCs != "")
            .ThenBy(p => p.NameCs)
            .ToListAsync(ct);

        // Deduplicate chain branches (Farm/Craft) by name+category, and attractions by name+category+municipality
        // so distinct landmarks sharing a name (e.g. two Špičák peaks) stay visible while duplicates never repeat.
        var uniqueAll = allMatching
            .DistinctBy(p => p.Kind is PlaceKind.Farm or PlaceKind.Craft
                ? $"{p.NameCs.Trim().ToLowerInvariant()}|{p.Category}"
                : $"{p.NameCs.Trim().ToLowerInvariant()}|{p.Category}|{(p.Municipality ?? p.RegionArea).Trim().ToLowerInvariant()}")
            .ToList();

        var totalCount = uniqueAll.Count;
        var items = uniqueAll
            .Skip(skip)
            .Take(take)
            .Select(p => PlaceMapper.ToSummary(p))
            .ToList();
        return new ListPlacesResponse(items, totalCount);
    }

    private static IQueryable<Place> BuildFilteredQuery(
        AppDbContext db,
        string normalizedKind,
        string normalizedCategory,
        string normalizedQuery,
        bool onlyWithImage)
    {
        var query = db.Places.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(normalizedKind) &&
            Enum.TryParse<PlaceKind>(normalizedKind, ignoreCase: true, out var parsedKind))
        {
            query = query.Where(p => p.Kind == parsedKind);
        }

        if (!string.IsNullOrWhiteSpace(normalizedCategory))
        {
            var aliases = ResolveCategoryAliases(normalizedCategory);
            query = query.Where(p => aliases.Contains(p.Category));
        }

        if (onlyWithImage)
        {
            query = query.Where(p => p.ImageUrl != "");
        }

        if (!string.IsNullOrWhiteSpace(normalizedQuery))
        {
            query = query.Where(p =>
                p.NameCs.ToLower().Contains(normalizedQuery) ||
                p.NameEn.ToLower().Contains(normalizedQuery) ||
                (p.NameDe != null && p.NameDe.ToLower().Contains(normalizedQuery)) ||
                (p.Municipality != null && p.Municipality.ToLower().Contains(normalizedQuery)) ||
                (p.Subcategory != null && p.Subcategory.ToLower().Contains(normalizedQuery)) ||
                p.SummaryCs.ToLower().Contains(normalizedQuery) ||
                p.SummaryEn.ToLower().Contains(normalizedQuery) ||
                p.RegionArea.ToLower().Contains(normalizedQuery));
        }

        return query;
    }

    private static string[] ResolveCategoryAliases(string category) =>
        category switch
        {
            "vanished_village" or "vanished-villages" => ["vanished_village", "vanished-villages"],
            "castle" or "castle_ruin" or "castles" => ["castle", "castle_ruin", "castles"],
            "peak" or "mountain_peak" or "peaks" => ["peak", "mountain_peak", "peaks"],
            "glacial_lake" or "lakes" => ["glacial_lake", "lakes"],
            "brewery" or "breweries" => ["brewery", "breweries"],
            "bakery" or "bakeries" => ["bakery", "bakeries"],
            "local_farm" => ["farm_shop", "local_farm", "farms", "bakeries", "breweries"],
            "farm_shop" or "farms" => ["farm_shop", "local_farm", "farms"],
            "craft" or "glassmaking" or "crafts" => ["craft", "glassmaking", "crafts"],
            _ => [category],
        };
}
