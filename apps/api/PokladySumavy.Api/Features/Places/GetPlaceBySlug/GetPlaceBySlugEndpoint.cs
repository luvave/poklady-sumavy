using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.External;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Places.GetPlaceBySlug;

public sealed class GetPlaceBySlugEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/places/{slug}", async (
            string slug,
            AppDbContext db,
            IWeatherClient weatherClient,
            CancellationToken ct) =>
        {
            var normalized = slug.Trim().ToLowerInvariant();
            var place = await db.Places
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    p => p.SlugCs == normalized || p.SlugEn == normalized,
                    ct);

            if (place is null)
            {
                return Results.Problem(
                    statusCode: StatusCodes.Status404NotFound,
                    title: "Place Not Found",
                    detail: $"No Šumava place matched slug '{slug}'.");
            }

            var otherProducers = await db.Places
                .AsNoTracking()
                .Where(p => p.Id != place.Id && (p.Kind == PlaceKind.Farm || p.Kind == PlaceKind.Craft))
                .ToListAsync(ct);

            var nearbyProducers = otherProducers
                .Select(p => new
                {
                    Place = p,
                    Distance = GeoMath.DistanceKm(place.Latitude, place.Longitude, p.Latitude, p.Longitude),
                })
                .Where(x => x.Distance <= 25.0)
                .OrderBy(x => x.Distance)
                .Take(4)
                .Select(x => PlaceMapper.ToSummary(x.Place, x.Distance))
                .ToList();

            var weather = await weatherClient.GetCurrentWeatherAsync(
                place.Latitude,
                place.Longitude,
                ct);

            return Results.Ok(PlaceMapper.ToDetail(place, nearbyProducers, weather));
        })
        .WithName("GetPlaceBySlug")
        .WithTags("Places")
        .Produces<PlaceDetailDto>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status404NotFound);
    }
}
