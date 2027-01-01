using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.Caching;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Stats;

public sealed record StatsResponse(
    int TotalPlaces,
    int AttractionsCount,
    int FarmsAndCraftsCount,
    int VanishedVillagesCount,
    int MonumentsCount,
    int WikidataEntitiesCount,
    int OsmProducersCount,
    int GameCandidatesCount,
    string Runtime,
    string DatabaseProvider,
    DateTimeOffset GeneratedAtUtc);

public sealed class GetStatsEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/stats", async (AppDbContext db, IAppCache cache, CancellationToken ct) =>
        {
            var response = await cache.GetOrCreateAsync(
                "stats:v2",
                async token =>
                {
                    var total = await db.Places.CountAsync(token);
                    var attractions = await db.Places.CountAsync(p => p.Kind == PlaceKind.Attraction, token);
                    var producers = await db.Places.CountAsync(p => p.Kind == PlaceKind.Farm || p.Kind == PlaceKind.Craft, token);
                    var vanished = await db.Places.CountAsync(p => p.Category == "vanished-villages", token);
                    var monuments = await db.Places.CountAsync(p => p.Category == "monuments" || p.Category == "castles", token);
                    var wikidata = await db.Places.CountAsync(p => p.WikidataQid != null && p.WikidataQid != "", token);
                    var osm = await db.Places.CountAsync(p => p.OsmId != null && p.OsmId != "", token);
                    var game = await db.Places.CountAsync(p => p.IsGameCandidate, token);

                    return new StatsResponse(
                        TotalPlaces: total,
                        AttractionsCount: attractions,
                        FarmsAndCraftsCount: producers,
                        VanishedVillagesCount: vanished,
                        MonumentsCount: monuments,
                        WikidataEntitiesCount: wikidata,
                        OsmProducersCount: osm,
                        GameCandidatesCount: game,
                        Runtime: System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
                        DatabaseProvider: db.Database.ProviderName ?? "Unknown",
                        GeneratedAtUtc: DateTimeOffset.UtcNow);
                },
                TimeSpan.FromMinutes(10),
                ct);

            return Results.Ok(response);
        })
        .WithName("GetStats")
        .WithTags("Stats")
        .Produces<StatsResponse>(StatusCodes.Status200OK);
    }
}
