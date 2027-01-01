using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.Caching;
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
            IAppCache cache,
            IHttpClientFactory httpClientFactory,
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

            // Bounding box pre-filter (~15 km) for fast spatial lookups on 2,800+ entities
            const double latDelta = 0.14;
            const double lonDelta = 0.22;
            var minLat = place.Latitude - latDelta;
            var maxLat = place.Latitude + latDelta;
            var minLon = place.Longitude - lonDelta;
            var maxLon = place.Longitude + lonDelta;

            var nearbyCandidates = await db.Places
                .AsNoTracking()
                .Where(p =>
                    p.Id != place.Id &&
                    ((p.Latitude >= minLat && p.Latitude <= maxLat && p.Longitude >= minLon && p.Longitude <= maxLon) ||
                     (place.Municipality != null && p.Municipality == place.Municipality)))
                .ToListAsync(ct);

            var nearbyProducers = nearbyCandidates
                .Where(p => p.Kind is PlaceKind.Farm or PlaceKind.Craft)
                .Select(p => new
                {
                    Place = p,
                    Distance = GeoMath.DistanceKm(place.Latitude, place.Longitude, p.Latitude, p.Longitude),
                })
                .Where(x => x.Distance <= 15.0)
                .OrderBy(x => x.Distance)
                .Take(6)
                .Select(x => PlaceMapper.ToSummary(x.Place, x.Distance))
                .ToList();

            var semanticRelations = new List<SemanticRelationDto>();

            if (!string.IsNullOrWhiteSpace(place.Municipality))
            {
                semanticRelations.AddRange(
                    nearbyCandidates
                        .Where(p => p.Kind == PlaceKind.Attraction && p.Municipality == place.Municipality)
                        .Select(p => new
                        {
                            Place = p,
                            Distance = GeoMath.DistanceKm(place.Latitude, place.Longitude, p.Latitude, p.Longitude),
                        })
                        .OrderBy(x => x.Distance)
                        .Take(6)
                        .Select(x => new SemanticRelationDto(
                            RelationType: "same-municipality",
                            SlugCs: x.Place.SlugCs,
                            SlugEn: x.Place.SlugEn,
                            NameCs: x.Place.NameCs,
                            NameEn: x.Place.NameEn,
                            NameDe: x.Place.NameDe,
                            Category: x.Place.Category,
                            Kind: x.Place.Kind.ToString().ToLowerInvariant(),
                            Year: x.Place.YearDissolved ?? x.Place.YearFounded,
                            DistanceKm: x.Distance)));
            }

            var existingRelSlugs = new HashSet<string>(semanticRelations.Select(r => r.SlugCs));
            semanticRelations.AddRange(
                nearbyCandidates
                    .Where(p => p.Kind == PlaceKind.Attraction && !existingRelSlugs.Contains(p.SlugCs))
                    .Select(p => new
                    {
                        Place = p,
                        Distance = GeoMath.DistanceKm(place.Latitude, place.Longitude, p.Latitude, p.Longitude),
                    })
                    .Where(x => x.Distance <= 8.0)
                    .OrderBy(x => x.Place.Category == "vanished-villages" ? 0 : 1)
                    .ThenBy(x => x.Distance)
                    .Take(6)
                    .Select(x => new SemanticRelationDto(
                        RelationType: x.Place.Category == "vanished-villages" ? "nearby-vanished" : "nearby-heritage",
                        SlugCs: x.Place.SlugCs,
                        SlugEn: x.Place.SlugEn,
                        NameCs: x.Place.NameCs,
                        NameEn: x.Place.NameEn,
                        NameDe: x.Place.NameDe,
                        Category: x.Place.Category,
                        Kind: x.Place.Kind.ToString().ToLowerInvariant(),
                        Year: x.Place.YearDissolved ?? x.Place.YearFounded,
                        DistanceKm: x.Distance)));

            var weatherTask = weatherClient.GetCurrentWeatherAsync(place.Latitude, place.Longitude, ct);
            var wikiCsTask = string.IsNullOrWhiteSpace(place.HistoryCs) && !string.IsNullOrWhiteSpace(place.WikipediaCsUrl)
                ? FetchWikipediaExtractAsync(place.WikipediaCsUrl, "cs", cache, httpClientFactory, ct)
                : Task.FromResult<string?>(null);
            var wikiEnTask = string.IsNullOrWhiteSpace(place.HistoryEn) && !string.IsNullOrWhiteSpace(place.WikipediaEnUrl)
                ? FetchWikipediaExtractAsync(place.WikipediaEnUrl, "en", cache, httpClientFactory, ct)
                : Task.FromResult<string?>(null);

            await Task.WhenAll(weatherTask, wikiCsTask, wikiEnTask);

            return Results.Ok(PlaceMapper.ToDetail(
                place,
                nearbyProducers,
                semanticRelations,
                weatherTask.Result,
                wikiCsTask.Result,
                wikiEnTask.Result));
        })
        .WithName("GetPlaceBySlug")
        .WithTags("Places")
        .Produces<PlaceDetailDto>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status404NotFound);
    }

    private static async Task<string?> FetchWikipediaExtractAsync(
        string wikiUrl,
        string lang,
        IAppCache cache,
        IHttpClientFactory httpClientFactory,
        CancellationToken ct)
    {
        const string marker = "/wiki/";
        var idx = wikiUrl.IndexOf(marker, StringComparison.OrdinalIgnoreCase);
        if (idx < 0)
        {
            return null;
        }

        var title = wikiUrl[(idx + marker.Length)..].Split('#')[0];
        var cacheKey = $"wiki:extract:{lang}:{title}";

        return await cache.GetOrCreateAsync<string?>(
            cacheKey,
            async token =>
            {
                try
                {
                    using var client = httpClientFactory.CreateClient();
                    client.Timeout = TimeSpan.FromSeconds(3);
                    client.DefaultRequestHeaders.UserAgent.ParseAdd("PokladySumavy/1.0 (https://poklady-sumavy.vercel.app)");
                    var apiUrl = $"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{title}";
                    using var res = await client.GetAsync(apiUrl, token);
                    if (!res.IsSuccessStatusCode)
                    {
                        return null;
                    }

                    await using var stream = await res.Content.ReadAsStreamAsync(token);
                    using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: token);
                    return doc.RootElement.TryGetProperty("extract", out var extract)
                        ? extract.GetString()
                        : null;
                }
                catch
                {
                    return null;
                }
            },
            TimeSpan.FromHours(12),
            ct);
    }
}
