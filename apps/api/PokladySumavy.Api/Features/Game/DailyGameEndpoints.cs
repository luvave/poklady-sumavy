using FluentValidation;
using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Features.Places;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Game;

public sealed record DailyRoundDto(
    int RoundNumber,
    Guid PlaceId,
    string HintCs,
    string HintEn,
    string Category,
    MediaAttributionDto Media);

public sealed record DailyGameResponse(
    DateOnly GameDate,
    int MaxScore,
    IReadOnlyList<DailyRoundDto> Rounds);

public sealed record SubmitGuessRequest(
    Guid PlaceId,
    double GuessedLatitude,
    double GuessedLongitude);

public sealed record SubmitGuessResponse(
    Guid PlaceId,
    string NameCs,
    string NameEn,
    string SlugCs,
    string SlugEn,
    double ActualLatitude,
    double ActualLongitude,
    double DistanceKm,
    int Score,
    string MapyCzUrl);

public sealed class SubmitGuessValidator : AbstractValidator<SubmitGuessRequest>
{
    public SubmitGuessValidator()
    {
        RuleFor(x => x.PlaceId).NotEmpty();
        RuleFor(x => x.GuessedLatitude).InclusiveBetween(48.0, 50.5);
        RuleFor(x => x.GuessedLongitude).InclusiveBetween(12.0, 15.5);
    }
}

public sealed class DailyGameEndpoints : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/game/daily", async (AppDbContext db, CancellationToken ct) =>
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var candidates = await db.Places
                .AsNoTracking()
                .Where(p => p.IsGameCandidate)
                .OrderBy(p => p.Id)
                .ToListAsync(ct);

            var seed = today.Year * 10000 + today.Month * 100 + today.Day;
            var rng = new Random(seed);
            var selected = candidates
                .OrderBy(_ => rng.Next())
                .Take(5)
                .Select((place, index) => new DailyRoundDto(
                    RoundNumber: index + 1,
                    PlaceId: place.Id,
                    HintCs: place.GameHintCs ?? place.SummaryCs,
                    HintEn: place.GameHintEn ?? place.SummaryEn,
                    Category: place.Category,
                    Media: new MediaAttributionDto(
                        place.ImageUrl,
                        place.ImageAuthor,
                        place.ImageLicense,
                        place.ImageSourceUrl)))
                .ToList();

            return Results.Ok(new DailyGameResponse(
                GameDate: today,
                MaxScore: selected.Count * 1000,
                Rounds: selected));
        })
        .WithName("GetDailyGame")
        .WithTags("Game")
        .Produces<DailyGameResponse>(StatusCodes.Status200OK);

        app.MapPost("/api/v1/game/daily/guess", async (
            SubmitGuessRequest request,
            IValidator<SubmitGuessRequest> validator,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var validation = await validator.ValidateAsync(request, ct);
            if (!validation.IsValid)
            {
                return Results.ValidationProblem(validation.ToDictionary());
            }

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var candidates = await db.Places
                .AsNoTracking()
                .Where(p => p.IsGameCandidate)
                .OrderBy(p => p.Id)
                .ToListAsync(ct);

            var seed = today.Year * 10000 + today.Month * 100 + today.Day;
            var rng = new Random(seed);
            var todayPlaces = candidates
                .OrderBy(_ => rng.Next())
                .Take(5)
                .ToList();

            var place = todayPlaces.FirstOrDefault(p => p.Id == request.PlaceId);
            if (place is null)
            {
                return Results.Problem(
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Invalid Daily Round",
                    detail: $"Place '{request.PlaceId}' is not part of today's daily challenge.");
            }

            var distanceKm = GeoMath.DistanceKm(
                request.GuessedLatitude,
                request.GuessedLongitude,
                place.Latitude,
                place.Longitude);
            var score = GeoMath.CalculateGuessScore(distanceKm);

            return Results.Ok(new SubmitGuessResponse(
                PlaceId: place.Id,
                NameCs: place.NameCs,
                NameEn: place.NameEn,
                SlugCs: place.SlugCs,
                SlugEn: place.SlugEn,
                ActualLatitude: place.Latitude,
                ActualLongitude: place.Longitude,
                DistanceKm: distanceKm,
                Score: score,
                MapyCzUrl: GeoMath.BuildMapyCzDeepLink(place.Latitude, place.Longitude, place.NameCs)));
        })
        .WithName("SubmitDailyGuess")
        .WithTags("Game")
        .Produces<SubmitGuessResponse>(StatusCodes.Status200OK)
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .RequireRateLimiting("writes");
    }
}
