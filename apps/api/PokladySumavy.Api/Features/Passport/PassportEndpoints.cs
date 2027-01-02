using FluentValidation;
using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Features.Places;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Passport;

public sealed record ChallengeProgressDto(
    string Key,
    string NameCs,
    string NameEn,
    int CompletedCount,
    int TargetCount);

public sealed record CheckInDto(
    Guid Id,
    Guid PlaceId,
    string PlaceNameCs,
    string PlaceNameEn,
    DateOnly VisitedOn,
    string? Note);

public sealed record ConsentDto(
    string TermsVersion,
    string PrivacyVersion,
    bool AnalyticsAccepted,
    DateTimeOffset ConsentedAt);

public sealed record PassportResponse(
    string UserId,
    IReadOnlyList<PlaceSummaryDto> Favorites,
    IReadOnlyList<CheckInDto> CheckIns,
    IReadOnlyList<ChallengeProgressDto> Challenges,
    ConsentDto? Consent);

public sealed record CreateCheckInRequest(Guid PlaceId, DateOnly? VisitedOn, string? Note);
public sealed record RecordConsentRequest(string TermsVersion, string PrivacyVersion, bool AnalyticsAccepted);

public sealed class CreateCheckInValidator : AbstractValidator<CreateCheckInRequest>
{
    public CreateCheckInValidator()
    {
        RuleFor(x => x.PlaceId).NotEmpty();
        RuleFor(x => x.Note).MaximumLength(1000);
    }
}

public sealed class RecordConsentValidator : AbstractValidator<RecordConsentRequest>
{
    public RecordConsentValidator()
    {
        RuleFor(x => x.TermsVersion).NotEmpty().MaximumLength(32);
        RuleFor(x => x.PrivacyVersion).NotEmpty().MaximumLength(32);
    }
}

public sealed class PassportEndpoints : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/me")
            .WithTags("Passport")
            .RequireAuthorization()
            .AddEndpointFilter(async (context, next) =>
            {
                context.HttpContext.Response.Headers.CacheControl = "no-store";
                return await next(context);
            });

        group.MapGet("/passport", async (
            HttpContext httpContext,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var userId = httpContext.User.GetUserId();
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Results.Unauthorized();
            }

            var places = await db.Places.AsNoTracking().ToDictionaryAsync(p => p.Id, ct);
            var favoriteIds = await db.UserFavorites
                .AsNoTracking()
                .Where(f => f.UserId == userId)
                .OrderByDescending(f => f.CreatedAt)
                .Select(f => f.PlaceId)
                .ToListAsync(ct);

            var checkIns = await db.UserCheckIns
                .AsNoTracking()
                .Where(c => c.UserId == userId)
                .OrderByDescending(c => c.VisitedOn)
                .ToListAsync(ct);

            var consent = await db.UserConsents
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.UserId == userId, ct);

            var visitedIds = checkIns.Select(c => c.PlaceId).ToHashSet();
            var visitedPlaces = visitedIds
                .Where(places.ContainsKey)
                .Select(id => places[id])
                .ToList();

            var challenges = new List<ChallengeProgressDto>
            {
                new("glacial_lakes", "Ledovcová jezera Šumavy", "Šumava Glacial Lakes",
                    visitedPlaces.Count(p => p.Category == "glacial_lake"), 4),
                new("vanished_villages", "Po stopách zaniklých obcí", "Lost Villages of Šumava",
                    visitedPlaces.Count(p => p.Category == "vanished_village"), 2),
                new("castles_and_peaks", "Hrady a výhledy", "Castles & Summits",
                    visitedPlaces.Count(p => p.Category is "castle" or "peak"), 4),
                new("local_tastes", "Chutě Šumavy (farmy & řemesla)", "Tastes of Šumava (Farms & Crafts)",
                    visitedPlaces.Count(p => p.Kind is PlaceKind.Farm or PlaceKind.Craft), 4),
            };

            var favoriteDtos = favoriteIds
                .Where(places.ContainsKey)
                .Select(id => PlaceMapper.ToSummary(places[id]))
                .ToList();

            var checkInDtos = checkIns
                .Where(c => places.ContainsKey(c.PlaceId))
                .Select(c => new CheckInDto(
                    c.Id,
                    c.PlaceId,
                    places[c.PlaceId].NameCs,
                    places[c.PlaceId].NameEn,
                    c.VisitedOn,
                    c.Note))
                .ToList();

            var consentDto = consent is null
                ? null
                : new ConsentDto(consent.TermsVersion, consent.PrivacyVersion, consent.AnalyticsAccepted, consent.ConsentedAt);

            return Results.Ok(new PassportResponse(userId, favoriteDtos, checkInDtos, challenges, consentDto));
        })
        .WithName("GetPassport")
        .Produces<PassportResponse>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized);

        group.MapPost("/favorites/{placeId:guid}", async (
            Guid placeId,
            HttpContext httpContext,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var userId = httpContext.User.GetUserId();
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Results.Unauthorized();
            }

            var placeExists = await db.Places.AnyAsync(p => p.Id == placeId, ct);
            if (!placeExists)
            {
                return Results.Problem(statusCode: StatusCodes.Status404NotFound, title: "Place Not Found");
            }

            var alreadyExists = await db.UserFavorites.AnyAsync(
                f => f.UserId == userId && f.PlaceId == placeId, ct);
            if (!alreadyExists)
            {
                db.UserFavorites.Add(new UserFavorite { UserId = userId, PlaceId = placeId });
                await db.SaveChangesAsync(ct);
            }

            return Results.NoContent();
        })
        .WithName("AddFavorite")
        .RequireRateLimiting("writes")
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapDelete("/favorites/{placeId:guid}", async (
            Guid placeId,
            HttpContext httpContext,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var userId = httpContext.User.GetUserId();
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Results.Unauthorized();
            }

            var fav = await db.UserFavorites
                .FirstOrDefaultAsync(f => f.UserId == userId && f.PlaceId == placeId, ct);
            if (fav is not null)
            {
                db.UserFavorites.Remove(fav);
                await db.SaveChangesAsync(ct);
            }

            return Results.NoContent();
        })
        .WithName("RemoveFavorite")
        .RequireRateLimiting("writes")
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status401Unauthorized);

        group.MapGet("/checkins/{id:guid}", async (
            Guid id,
            HttpContext httpContext,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var userId = httpContext.User.GetUserId();
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Results.Unauthorized();
            }

            var checkIn = await db.UserCheckIns
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId, ct);
            if (checkIn is null)
            {
                return Results.Problem(statusCode: StatusCodes.Status404NotFound, title: "Check-in Not Found");
            }

            var place = await db.Places.AsNoTracking().FirstOrDefaultAsync(p => p.Id == checkIn.PlaceId, ct);
            return Results.Ok(new CheckInDto(
                checkIn.Id,
                checkIn.PlaceId,
                place?.NameCs ?? string.Empty,
                place?.NameEn ?? string.Empty,
                checkIn.VisitedOn,
                checkIn.Note));
        })
        .WithName("GetCheckInById")
        .Produces<CheckInDto>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPost("/checkins", async (
            CreateCheckInRequest request,
            IValidator<CreateCheckInRequest> validator,
            HttpContext httpContext,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var userId = httpContext.User.GetUserId();
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Results.Unauthorized();
            }

            var validation = await validator.ValidateAsync(request, ct);
            if (!validation.IsValid)
            {
                return Results.ValidationProblem(validation.ToDictionary());
            }

            var place = await db.Places.AsNoTracking().FirstOrDefaultAsync(p => p.Id == request.PlaceId, ct);
            if (place is null)
            {
                return Results.Problem(statusCode: StatusCodes.Status404NotFound, title: "Place Not Found");
            }

            var checkIn = new UserCheckIn
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                PlaceId = request.PlaceId,
                VisitedOn = request.VisitedOn ?? DateOnly.FromDateTime(DateTime.UtcNow),
                Note = request.Note?.Trim(),
            };

            db.UserCheckIns.Add(checkIn);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/v1/me/checkins/{checkIn.Id}", new CheckInDto(
                checkIn.Id,
                checkIn.PlaceId,
                place.NameCs,
                place.NameEn,
                checkIn.VisitedOn,
                checkIn.Note));
        })
        .WithName("CreateCheckIn")
        .RequireRateLimiting("writes")
        .Produces<CheckInDto>(StatusCodes.Status201Created)
        .ProducesValidationProblem()
        .Produces(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPost("/consent", async (
            RecordConsentRequest request,
            IValidator<RecordConsentRequest> validator,
            HttpContext httpContext,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var userId = httpContext.User.GetUserId();
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Results.Unauthorized();
            }

            var validation = await validator.ValidateAsync(request, ct);
            if (!validation.IsValid)
            {
                return Results.ValidationProblem(validation.ToDictionary());
            }

            var existing = await db.UserConsents.FirstOrDefaultAsync(c => c.UserId == userId, ct);
            if (existing is null)
            {
                existing = new UserConsent
                {
                    UserId = userId,
                    TermsVersion = request.TermsVersion,
                    PrivacyVersion = request.PrivacyVersion,
                    AnalyticsAccepted = request.AnalyticsAccepted,
                    ConsentedAt = DateTimeOffset.UtcNow,
                };
                db.UserConsents.Add(existing);
            }
            else
            {
                existing.TermsVersion = request.TermsVersion;
                existing.PrivacyVersion = request.PrivacyVersion;
                existing.AnalyticsAccepted = request.AnalyticsAccepted;
                existing.ConsentedAt = DateTimeOffset.UtcNow;
            }

            await db.SaveChangesAsync(ct);
            return Results.Ok(new ConsentDto(
                existing.TermsVersion,
                existing.PrivacyVersion,
                existing.AnalyticsAccepted,
                existing.ConsentedAt));
        })
        .WithName("RecordConsent")
        .RequireRateLimiting("writes")
        .Produces<ConsentDto>(StatusCodes.Status200OK)
        .ProducesValidationProblem()
        .Produces(StatusCodes.Status401Unauthorized);

        group.MapGet("/export", async (
            HttpContext httpContext,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var userId = httpContext.User.GetUserId();
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Results.Unauthorized();
            }

            var favorites = await db.UserFavorites.AsNoTracking().Where(f => f.UserId == userId).ToListAsync(ct);
            var checkIns = await db.UserCheckIns.AsNoTracking().Where(c => c.UserId == userId).ToListAsync(ct);
            var consent = await db.UserConsents.AsNoTracking().FirstOrDefaultAsync(c => c.UserId == userId, ct);
            var scores = await db.DailyGameScores.AsNoTracking().Where(s => s.UserId == userId).ToListAsync(ct);

            return Results.Ok(new
            {
                ExportedAtUtc = DateTimeOffset.UtcNow,
                UserId = userId,
                Consent = consent,
                Favorites = favorites,
                CheckIns = checkIns,
                DailyGameScores = scores,
            });
        })
        .WithName("ExportUserData")
        .Produces(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized);

        group.MapDelete("/account", async (
            HttpContext httpContext,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var userId = httpContext.User.GetUserId();
            if (string.IsNullOrWhiteSpace(userId))
            {
                return Results.Unauthorized();
            }

            db.UserFavorites.RemoveRange(db.UserFavorites.Where(f => f.UserId == userId));
            db.UserCheckIns.RemoveRange(db.UserCheckIns.Where(c => c.UserId == userId));
            db.UserConsents.RemoveRange(db.UserConsents.Where(c => c.UserId == userId));
            db.DailyGameScores.RemoveRange(db.DailyGameScores.Where(s => s.UserId == userId));
            await db.SaveChangesAsync(ct);

            return Results.NoContent();
        })
        .WithName("DeleteAccountData")
        .RequireRateLimiting("writes")
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status401Unauthorized);
    }
}
