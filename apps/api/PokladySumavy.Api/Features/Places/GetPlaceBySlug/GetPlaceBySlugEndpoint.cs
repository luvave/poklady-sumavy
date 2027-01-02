using System.Globalization;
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

            // 1. Same municipality (Wikidata P131)
            if (!string.IsNullOrWhiteSpace(place.Municipality))
            {
                var muni = place.Municipality;
                semanticRelations.AddRange(
                    nearbyCandidates
                        .Where(p => p.Kind == PlaceKind.Attraction && p.Municipality == muni)
                        .Select(p => new
                        {
                            Place = p,
                            Distance = GeoMath.DistanceKm(place.Latitude, place.Longitude, p.Latitude, p.Longitude),
                        })
                        .OrderBy(x => x.Distance)
                        .Take(6)
                        .Select(x => new SemanticRelationDto(
                            RelationType: "same-municipality",
                            RelationReasonCs: $"Patří do stejné obce {muni} (Wikidata P131) · {x.Distance:0.0} km odtud",
                            RelationReasonEn: $"Located in the same municipality {muni} (Wikidata P131) · {x.Distance:0.0} km away",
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

            // 2. Nearby vanished villages & related heritage with explicit reason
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
                    .OrderBy(x => x.Place.Category is "vanished-villages" or "vanished_village" ? 0 : 1)
                    .ThenBy(x => x.Distance)
                    .Take(6)
                    .Select(x =>
                    {
                        var isVanished = x.Place.Category is "vanished-villages" or "vanished_village";
                        var yearNoteCs = x.Place.YearDissolved.HasValue
                            ? $" (zanikla {x.Place.YearDissolved})"
                            : x.Place.YearFounded.HasValue
                                ? $" (založena {x.Place.YearFounded})"
                                : string.Empty;
                        var yearNoteEn = x.Place.YearDissolved.HasValue
                            ? $" (dissolved {x.Place.YearDissolved})"
                            : x.Place.YearFounded.HasValue
                                ? $" (founded {x.Place.YearFounded})"
                                : string.Empty;

                        var reasonCs = isVanished
                            ? $"Zaniklá šumavská osada v blízkém okolí ({x.Distance:0.0} km){yearNoteCs}"
                            : !string.IsNullOrWhiteSpace(x.Place.NpuId)
                                ? $"Kulturní památka NPÚ ({x.Place.NpuId}) ve vzdálenosti {x.Distance:0.0} km{yearNoteCs}"
                                : $"Blízké šumavské místo ve vzdálenosti {x.Distance:0.0} km{yearNoteCs}";

                        var reasonEn = isVanished
                            ? $"Nearby vanished Šumava settlement ({x.Distance:0.0} km away){yearNoteEn}"
                            : !string.IsNullOrWhiteSpace(x.Place.NpuId)
                                ? $"Registered NPÚ heritage monument ({x.Place.NpuId}) {x.Distance:0.0} km away{yearNoteEn}"
                                : $"Nearby Šumava landmark {x.Distance:0.0} km away{yearNoteEn}";

                        return new SemanticRelationDto(
                            RelationType: isVanished ? "nearby-vanished" : "nearby-heritage",
                            RelationReasonCs: reasonCs,
                            RelationReasonEn: reasonEn,
                            SlugCs: x.Place.SlugCs,
                            SlugEn: x.Place.SlugEn,
                            NameCs: x.Place.NameCs,
                            NameEn: x.Place.NameEn,
                            NameDe: x.Place.NameDe,
                            Category: x.Place.Category,
                            Kind: x.Place.Kind.ToString().ToLowerInvariant(),
                            Year: x.Place.YearDissolved ?? x.Place.YearFounded,
                            DistanceKm: x.Distance);
                    }));

            var weatherTask = weatherClient.GetCurrentWeatherAsync(place.Latitude, place.Longitude, ct);
            var wikiCsTask = !string.IsNullOrWhiteSpace(place.WikipediaCsUrl)
                ? FetchWikipediaSummaryAsync(place.WikipediaCsUrl, "cs", cache, httpClientFactory, ct)
                : Task.FromResult<WikiSummary?>(null);
            var wikiEnTask = !string.IsNullOrWhiteSpace(place.WikipediaEnUrl)
                ? FetchWikipediaSummaryAsync(place.WikipediaEnUrl, "en", cache, httpClientFactory, ct)
                : Task.FromResult<WikiSummary?>(null);

            await Task.WhenAll(weatherTask, wikiCsTask, wikiEnTask);

            var wikiCs = wikiCsTask.Result;
            var wikiEn = wikiEnTask.Result;
            var fallbackImage = wikiCs?.ThumbnailUrl ?? wikiEn?.ThumbnailUrl;
            var fallbackImageSource = wikiCs?.ThumbnailUrl is not null
                ? place.WikipediaCsUrl
                : wikiEn?.ThumbnailUrl is not null
                    ? place.WikipediaEnUrl
                    : null;
            var semanticFacts = BuildSemanticFacts(place);

            return Results.Ok(PlaceMapper.ToDetail(
                place,
                nearbyProducers,
                semanticRelations,
                semanticFacts,
                weatherTask.Result,
                wikiCs?.Extract,
                wikiEn?.Extract,
                fallbackImage,
                fallbackImageSource));
        })
        .WithName("GetPlaceBySlug")
        .WithTags("Places")
        .Produces<PlaceDetailDto>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status404NotFound);
    }

    private static List<SemanticFactDto> BuildSemanticFacts(Place place)
    {
        var facts = new List<SemanticFactDto>();

        if (!string.IsNullOrWhiteSpace(place.NameDe) && !string.Equals(place.NameDe, place.NameCs, StringComparison.OrdinalIgnoreCase))
        {
            facts.Add(new SemanticFactDto(
                "Historický německý název",
                "Historical German name",
                place.NameDe,
                place.NameDe));
        }

        if (!string.IsNullOrWhiteSpace(place.Municipality))
        {
            facts.Add(new SemanticFactDto(
                "Obec / správní celek",
                "Municipality",
                place.Municipality,
                place.Municipality));
        }

        if (place.YearFounded.HasValue)
        {
            var yr = place.YearFounded.Value.ToString(CultureInfo.InvariantCulture);
            facts.Add(new SemanticFactDto("Rok založení / první zmínka", "Founded / first mention", yr, yr));
        }

        if (place.YearDissolved.HasValue)
        {
            var yr = place.YearDissolved.Value.ToString(CultureInfo.InvariantCulture);
            facts.Add(new SemanticFactDto("Rok zániku / vysídlení", "Year dissolved", yr, yr));
        }

        if (!string.IsNullOrWhiteSpace(place.HistoricalEra))
        {
            var eraEn = place.HistoricalEra
                .Replace("Zanikla ", "Dissolved ", StringComparison.OrdinalIgnoreCase)
                .Replace("Založeno ", "Founded ", StringComparison.OrdinalIgnoreCase)
                .Replace("od ", "since ", StringComparison.OrdinalIgnoreCase)
                .Replace("století", "century", StringComparison.OrdinalIgnoreCase)
                .Replace("Počátek ", "Early ", StringComparison.OrdinalIgnoreCase);
            facts.Add(new SemanticFactDto("Historické období", "Historical era", place.HistoricalEra, eraEn));
        }

        if (place.ElevationM.HasValue)
        {
            var elevCs = $"{place.ElevationM.Value} m n. m.";
            var elevEn = $"{place.ElevationM.Value} m above sea level";
            facts.Add(new SemanticFactDto("Nadmořská výška", "Elevation", elevCs, elevEn));
        }

        if (!string.IsNullOrWhiteSpace(place.NpuId))
        {
            facts.Add(new SemanticFactDto(
                "Památkový katalog NPÚ",
                "NPÚ Heritage Registry",
                $"č. {place.NpuId}",
                $"No. {place.NpuId}",
                $"https://pamatkovykatalog.cz/uskp/podle-relevance/1/seznam?katCislo={Uri.EscapeDataString(place.NpuId)}"));
        }

        if (!string.IsNullOrWhiteSpace(place.WikidataQid))
        {
            facts.Add(new SemanticFactDto(
                "Identifikátor Wikidata",
                "Wikidata Identifier",
                place.WikidataQid,
                place.WikidataQid,
                $"https://www.wikidata.org/wiki/{place.WikidataQid}"));
        }

        if (!string.IsNullOrWhiteSpace(place.OpeningHours))
        {
            facts.Add(new SemanticFactDto("Otevírací doba", "Opening hours", place.OpeningHours, place.OpeningHours));
        }

        if (!string.IsNullOrWhiteSpace(place.Phone))
        {
            facts.Add(new SemanticFactDto("Telefon", "Phone", place.Phone, place.Phone));
        }

        if (!string.IsNullOrWhiteSpace(place.Subcategory))
        {
            facts.Add(new SemanticFactDto("Typ provozu (OSM)", "OSM Classification", place.Subcategory, place.Subcategory));
        }

        var coords = $"{place.Latitude.ToString("F5", CultureInfo.InvariantCulture)}° N, {place.Longitude.ToString("F5", CultureInfo.InvariantCulture)}° E";
        facts.Add(new SemanticFactDto("Souřadnice GPS", "GPS Coordinates", coords, coords));

        return facts;
    }

    private sealed record WikiSummary(string? Extract, string? ThumbnailUrl);

    private static async Task<WikiSummary?> FetchWikipediaSummaryAsync(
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
        var cacheKey = $"wiki:summary:v2:{lang}:{title}";

        return await cache.GetOrCreateAsync<WikiSummary?>(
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
                    var extract = doc.RootElement.TryGetProperty("extract", out var extEl)
                        ? extEl.GetString()
                        : null;
                    string? thumb = null;
                    if (doc.RootElement.TryGetProperty("thumbnail", out var thumbEl) &&
                        thumbEl.TryGetProperty("source", out var srcEl))
                    {
                        thumb = srcEl.GetString();
                    }

                    return new WikiSummary(extract, thumb);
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
