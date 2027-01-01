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
                var cat = category.Trim().ToLowerInvariant();
                query = query.Where(p => p.Category == cat);
            }

            var places = await query.OrderBy(p => p.NameCs).ToListAsync(ct);

            if (!string.IsNullOrWhiteSpace(q))
            {
                var term = q.Trim();
                places = places
                    .Where(p =>
                        p.NameCs.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                        p.NameEn.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                        p.SummaryCs.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                        p.SummaryEn.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                        p.RegionArea.Contains(term, StringComparison.OrdinalIgnoreCase))
                    .ToList();
            }

            IReadOnlyList<PlaceSummaryDto> items;
            if (nearLat.HasValue && nearLon.HasValue)
            {
                var maxRadius = radiusKm is > 0 ? radiusKm.Value : 15.0;
                items = places
                    .Select(p => new
                    {
                        Place = p,
                        Distance = GeoMath.DistanceKm(nearLat.Value, nearLon.Value, p.Latitude, p.Longitude),
                    })
                    .Where(x => x.Distance <= maxRadius)
                    .OrderBy(x => x.Distance)
                    .Select(x => PlaceMapper.ToSummary(x.Place, x.Distance))
                    .ToList();
            }
            else
            {
                items = places.Select(p => PlaceMapper.ToSummary(p)).ToList();
            }

            return Results.Ok(new ListPlacesResponse(items, items.Count));
        })
        .WithName("ListPlaces")
        .WithTags("Places")
        .Produces<ListPlacesResponse>(StatusCodes.Status200OK);
    }
}
