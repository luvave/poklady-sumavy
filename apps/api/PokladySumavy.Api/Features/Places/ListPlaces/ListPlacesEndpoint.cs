using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Places.ListPlaces;

public sealed record ListPlacesResponse(
    IReadOnlyList<PlaceSummaryDto> Items,
    int TotalCount);

public sealed class ListPlacesEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/places", async (
            AppDbContext db,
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
            var query = db.Places.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(kind) &&
                Enum.TryParse<PlaceKind>(kind, ignoreCase: true, out var parsedKind))
            {
                query = query.Where(p => p.Kind == parsedKind);
            }

            if (!string.IsNullOrWhiteSpace(category))
            {
                var aliases = ResolveCategoryAliases(category.Trim().ToLowerInvariant());
                query = query.Where(p => aliases.Contains(p.Category));
            }

            if (hasImage == true)
            {
                query = query.Where(p => p.ImageUrl != "");
            }

            var places = await query.ToListAsync(ct);

            if (!string.IsNullOrWhiteSpace(q))
            {
                var term = q.Trim();
                places = places
                    .Where(p =>
                        p.NameCs.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                        p.NameEn.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                        (p.NameDe?.Contains(term, StringComparison.OrdinalIgnoreCase) ?? false) ||
                        (p.Municipality?.Contains(term, StringComparison.OrdinalIgnoreCase) ?? false) ||
                        p.SummaryCs.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                        p.RegionArea.Contains(term, StringComparison.OrdinalIgnoreCase))
                    .ToList();
            }

            var take = Math.Clamp(limit ?? 60, 1, 500);
            var skip = Math.Max(offset ?? 0, 0);

            int totalCount;
            IReadOnlyList<PlaceSummaryDto> items;
            if (nearLat.HasValue && nearLon.HasValue)
            {
                var maxRadius = radiusKm is > 0 ? radiusKm.Value : 15.0;
                var spatial = places
                    .Select(p => new
                    {
                        Place = p,
                        Distance = GeoMath.DistanceKm(nearLat.Value, nearLon.Value, p.Latitude, p.Longitude),
                    })
                    .Where(x => x.Distance <= maxRadius)
                    .OrderBy(x => x.Distance)
                    .ToList();

                totalCount = spatial.Count;
                items = spatial
                    .Skip(skip)
                    .Take(take)
                    .Select(x => PlaceMapper.ToSummary(x.Place, x.Distance))
                    .ToList();
            }
            else
            {
                var ordered = places
                    .OrderByDescending(p => !string.IsNullOrEmpty(p.ImageUrl))
                    .ThenByDescending(p => !string.IsNullOrEmpty(p.HistoryCs))
                    .ThenBy(p => p.NameCs)
                    .ToList();

                totalCount = ordered.Count;
                items = ordered
                    .Skip(skip)
                    .Take(take)
                    .Select(p => PlaceMapper.ToSummary(p))
                    .ToList();
            }

            return Results.Ok(new ListPlacesResponse(items, totalCount));
        })
        .WithName("ListPlaces")
        .WithTags("Places")
        .Produces<ListPlacesResponse>(StatusCodes.Status200OK);
    }

    private static string[] ResolveCategoryAliases(string category) =>
        category switch
        {
            "vanished_village" or "vanished-villages" => ["vanished_village", "vanished-villages"],
            "castle_ruin" or "castles" => ["castle_ruin", "castles"],
            "mountain_peak" or "peaks" => ["mountain_peak", "peaks"],
            "glacial_lake" or "lakes" => ["glacial_lake", "lakes"],
            "local_farm" => ["local_farm", "farms", "bakeries", "breweries"],
            "farms" => ["local_farm", "farms"],
            "glassmaking" or "crafts" => ["glassmaking", "crafts"],
            _ => [category],
        };
}
