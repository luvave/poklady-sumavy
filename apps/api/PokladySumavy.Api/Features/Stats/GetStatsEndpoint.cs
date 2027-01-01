using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Stats;

public sealed record StatsResponse(
    int TotalPlaces,
    int AttractionsCount,
    int FarmsAndCraftsCount,
    int GameCandidatesCount,
    string Runtime,
    string DatabaseProvider,
    DateTimeOffset GeneratedAtUtc);

public sealed class GetStatsEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/stats", async (AppDbContext db, CancellationToken ct) =>
        {
            var places = await db.Places.AsNoTracking().ToListAsync(ct);
            var response = new StatsResponse(
                TotalPlaces: places.Count,
                AttractionsCount: places.Count(p => p.Kind == PlaceKind.Attraction),
                FarmsAndCraftsCount: places.Count(p => p.Kind is PlaceKind.Farm or PlaceKind.Craft),
                GameCandidatesCount: places.Count(p => p.IsGameCandidate),
                Runtime: System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
                DatabaseProvider: db.Database.ProviderName ?? "Unknown",
                GeneratedAtUtc: DateTimeOffset.UtcNow);

            return Results.Ok(response);
        })
        .WithName("GetStats")
        .WithTags("Stats")
        .Produces<StatsResponse>(StatusCodes.Status200OK);
    }
}
