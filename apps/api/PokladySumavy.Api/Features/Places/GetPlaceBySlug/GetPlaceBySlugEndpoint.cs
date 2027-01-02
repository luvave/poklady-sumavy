using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.Caching;
using PokladySumavy.Api.Infrastructure.External;
using PokladySumavy.Api.Infrastructure.Persistence;
using PokladySumavy.Api.Infrastructure.Sync;

namespace PokladySumavy.Api.Features.Places.GetPlaceBySlug;

public sealed partial class GetPlaceBySlugEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/places/{slug}", async (
            string slug,
            AppDbContext db,
            IWeatherClient weatherClient,
            IAppCache cache,
            IHttpClientFactory httpClientFactory,
            IOptions<AtlasOptions> atlasOptions,
            CancellationToken ct) =>
        {
            var cfg = atlasOptions.Value;
            var normalized = slug.Trim().ToLowerInvariant();
            var place = await db.Places
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    p => p.SlugCs == normalized || p.SlugEn == normalized,
                    ct);

            if (place is null)
            {
                return Results.Problem(
                    title: "Place not found",
                    detail: $"No Šumava place matches slug '{slug}'.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            // 1. Nearby local producers (farms, bakeries, breweries, crafts) within 15 km
            var producers = await db.Places
                .AsNoTracking()
                .Where(p => p.Id != place.Id && (p.Kind == PlaceKind.Farm || p.Kind == PlaceKind.Craft))
                .ToListAsync(ct);

            var nearbyProducers = producers
                .Select(p => new
                {
                    Place = p,
                    Distance = GeoMath.DistanceKm(place.Latitude, place.Longitude, p.Latitude, p.Longitude),
                })
                .Where(x => x.Distance <= cfg.NearbyProducerRadiusKm)
                .OrderBy(x => x.Distance)
                .DistinctBy(x => $"{x.Place.NameCs.Trim().ToLowerInvariant()}|{x.Place.Category}")
                .Take(cfg.MaxNearbyProducers)
                .Select(x => PlaceMapper.ToSummary(x.Place, Math.Round(x.Distance, 1)))
                .ToList();

            // 2. Semantic Graph Relations with explicit, human-readable explanations of WHY they are related
            var semanticRelations = new List<SemanticRelationDto>();

            if (!string.IsNullOrWhiteSpace(place.Municipality))
            {
                var sameMunicipality = await db.Places
                    .AsNoTracking()
                    .Where(p => p.Id != place.Id && p.Municipality == place.Municipality)
                    .Take(12)
                    .ToListAsync(ct);

                foreach (var rel in sameMunicipality
                             .Select(p => new
                             {
                                 Place = p,
                                 Distance = Math.Round(GeoMath.DistanceKm(place.Latitude, place.Longitude, p.Latitude, p.Longitude), 1),
                             })
                             .OrderBy(x => x.Distance)
                             .Take(6))
                {
                    var yearSuffixCs = rel.Place.YearDissolved.HasValue ? $" · zanikla {rel.Place.YearDissolved}" : string.Empty;
                    var yearSuffixEn = rel.Place.YearDissolved.HasValue ? $" · dissolved {rel.Place.YearDissolved}" : string.Empty;
                    semanticRelations.Add(new SemanticRelationDto(
                        RelationType: "same-municipality",
                        RelationReasonCs: $"Patří do stejné obce {place.Municipality} · {rel.Distance.ToString("0.0", CultureInfo.InvariantCulture)} km odtud{yearSuffixCs}",
                        RelationReasonEn: $"Same municipality {place.Municipality} · {rel.Distance.ToString("0.0", CultureInfo.InvariantCulture)} km away{yearSuffixEn}",
                        SlugCs: rel.Place.SlugCs,
                        SlugEn: rel.Place.SlugEn,
                        NameCs: rel.Place.NameCs,
                        NameEn: rel.Place.NameEn,
                        NameDe: rel.Place.NameDe,
                        Category: rel.Place.Category,
                        Kind: rel.Place.Kind.ToString().ToLowerInvariant(),
                        Year: rel.Place.YearDissolved ?? rel.Place.YearFounded,
                        DistanceKm: rel.Distance));
                }
            }

            // Nearby heritage & vanished villages within 8 km bounding box
            const double delta = 0.08;
            var nearbyHeritage = await db.Places
                .AsNoTracking()
                .Where(p =>
                    p.Id != place.Id &&
                    p.Kind == PlaceKind.Attraction &&
                    p.Latitude >= place.Latitude - delta && p.Latitude <= place.Latitude + delta &&
                    p.Longitude >= place.Longitude - delta && p.Longitude <= place.Longitude + delta)
                .Take(40)
                .ToListAsync(ct);

            var existingSlugs = semanticRelations.Select(r => r.SlugCs).ToHashSet(StringComparer.OrdinalIgnoreCase);
            var closestHeritage = nearbyHeritage
                .Where(p => !existingSlugs.Contains(p.SlugCs))
                .Select(p => new
                {
                    Place = p,
                    Distance = Math.Round(GeoMath.DistanceKm(place.Latitude, place.Longitude, p.Latitude, p.Longitude), 1),
                })
                .OrderBy(x => x.Distance)
                .Take(6)
                .Select(x =>
                {
                    var isVanished = x.Place.Category is "vanished-villages" or "vanished_village";
                    var sameCategory = string.Equals(x.Place.Category, place.Category, StringComparison.OrdinalIgnoreCase);
                    var distStr = x.Distance.ToString("0.0", CultureInfo.InvariantCulture);

                    var reasonCs = isVanished
                        ? $"Zaniklá šumavská osada v bezprostředním okolí ({distStr} km){(x.Place.YearDissolved.HasValue ? $" · zánik {x.Place.YearDissolved}" : string.Empty)}"
                        : sameCategory
                            ? $"Stejná kategorie v okolí ({distStr} km){(!string.IsNullOrEmpty(x.Place.NpuId) ? $" · památka NPÚ" : string.Empty)}"
                            : !string.IsNullOrEmpty(x.Place.NpuId)
                                ? $"Blízká kulturní památka NPÚ ({distStr} km odtud)"
                                : $"Blízké šumavské místo ({distStr} km odtud)";

                    var reasonEn = isVanished
                        ? $"Nearby vanished Šumava village ({distStr} km away){(x.Place.YearDissolved.HasValue ? $" · dissolved {x.Place.YearDissolved}" : string.Empty)}"
                        : sameCategory
                            ? $"Same category nearby ({distStr} km away){(!string.IsNullOrEmpty(x.Place.NpuId) ? " · NPÚ heritage" : string.Empty)}"
                            : !string.IsNullOrEmpty(x.Place.NpuId)
                                ? $"Nearby NPÚ heritage monument ({distStr} km away)"
                                : $"Nearby Šumava landmark ({distStr} km away)";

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
                });

            semanticRelations.AddRange(closestHeritage);

            // 3. Fast-budget parallel enrichment (<= 700ms cap so Place Detail NEVER stalls on slow external APIs)
            // Photos are strictly entity-specific (Wikidata P18/P373, exact Wikipedia article, or producer's own site) —
            // never random nearby coordinate geosearch photos from unrelated places.
            var weatherTask = weatherClient.GetCurrentWeatherAsync(place.Latitude, place.Longitude, ct);
            var wikiCsTask = !string.IsNullOrWhiteSpace(place.WikipediaCsUrl)
                ? FetchWikipediaSummaryAsync(place.WikipediaCsUrl, "cs", cache, httpClientFactory, cfg, ct)
                : Task.FromResult<WikiSummary?>(null);
            var wikiEnTask = !string.IsNullOrWhiteSpace(place.WikipediaEnUrl)
                ? FetchWikipediaSummaryAsync(place.WikipediaEnUrl, "en", cache, httpClientFactory, cfg, ct)
                : Task.FromResult<WikiSummary?>(null);
            var wikidataEnrichmentTask = !string.IsNullOrWhiteSpace(place.WikidataQid)
                ? FetchWikidataDeepClaimsAsync(place.WikidataQid, cache, httpClientFactory, cfg, ct)
                : Task.FromResult<WikidataDeepInfo?>(null);
            var peopleTask = !string.IsNullOrWhiteSpace(place.WikidataQid)
                ? FetchRelatedPeopleAsync(place.WikidataQid, cache, httpClientFactory, cfg, ct)
                : Task.FromResult<IReadOnlyList<RelatedPersonDto>>([]);
            var producerWebTask = (place.Kind == PlaceKind.Farm || place.Kind == PlaceKind.Craft) && !string.IsNullOrWhiteSpace(place.WebsiteUrl)
                ? FetchProducerWebsiteCachedAsync(place.WebsiteUrl, cache, cfg, ct)
                : Task.FromResult<ProducerWebMetadata?>(null);

            var allEnrichment = Task.WhenAll(weatherTask, wikiCsTask, wikiEnTask, wikidataEnrichmentTask, peopleTask, producerWebTask);
            await Task.WhenAny(allEnrichment, Task.Delay(700, ct));

            var wdInfo = wikidataEnrichmentTask.IsCompletedSuccessfully ? wikidataEnrichmentTask.Result : null;
            IReadOnlyList<GalleryPhotoDto> categoryPhotos = Array.Empty<GalleryPhotoDto>();
            if (!string.IsNullOrWhiteSpace(wdInfo?.CommonsCategory))
            {
                var catTask = FetchCommonsCategoryPhotosAsync(wdInfo.CommonsCategory, place.NameCs, cache, httpClientFactory, cfg, ct);
                await Task.WhenAny(catTask, Task.Delay(350, ct));
                if (catTask.IsCompletedSuccessfully)
                {
                    categoryPhotos = catTask.Result;
                }
            }

            var wikiCs = wikiCsTask.IsCompletedSuccessfully ? wikiCsTask.Result : null;
            var wikiEn = wikiEnTask.IsCompletedSuccessfully ? wikiEnTask.Result : null;
            var producerWeb = producerWebTask.IsCompletedSuccessfully ? producerWebTask.Result : null;
            var relatedPeople = peopleTask.IsCompletedSuccessfully ? peopleTask.Result : Array.Empty<RelatedPersonDto>();
            var weather = weatherTask.IsCompletedSuccessfully ? weatherTask.Result : null;
            var fallbackImage = producerWeb?.ImageUrl ?? wikiCs?.ThumbnailUrl ?? wikiEn?.ThumbnailUrl;
            var fallbackImageSource = producerWeb?.ImageUrl is not null
                ? place.WebsiteUrl
                : wikiCs?.ThumbnailUrl is not null
                    ? place.WikipediaCsUrl
                    : wikiEn?.ThumbnailUrl is not null
                        ? place.WikipediaEnUrl
                        : null;

            var gallery = BuildGallery(place, categoryPhotos, Array.Empty<GalleryPhotoDto>(), wikiCs, wikiEn, producerWeb, cfg.MaxGalleryPhotos);
            var semanticFacts = BuildSemanticFacts(place, wdInfo);
            var (vanishedCs, vanishedEn) = BuildVanishedContext(place);
            var timeline = BuildTimeline(place, vanishedCs, vanishedEn, cfg.MinTimelineEvents);

            if (producerWeb is { Products.Count: > 0 } && place.ProductsCs.Length == 0)
            {
                var items = producerWeb.Products.Take(6).ToArray();
                place.ProductsCs = items;
                place.ProductsEn = items;
            }

            return Results.Ok(PlaceMapper.ToDetail(
                place,
                nearbyProducers,
                semanticRelations,
                semanticFacts,
                gallery,
                relatedPeople,
                timeline,
                weather,
                wikiCs?.Extract,
                wikiEn?.Extract,
                fallbackImage,
                fallbackImageSource,
                vanishedCs,
                vanishedEn));
        })
        .WithName("GetPlaceBySlug")
        .WithTags("Places")
        .Produces<PlaceDetailDto>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status404NotFound);
    }

    public static string NormalizePhotoKey(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return string.Empty;
        }

        var withoutQuery = url.Split('?', '#')[0];
        var decoded = Uri.UnescapeDataString(withoutQuery);
        var lastSegment = decoded.Split('/').LastOrDefault() ?? decoded;

        // Strip Wikimedia thumbnail size prefix like "960px-Castle_Kasperk.jpg"
        var pxIdx = lastSegment.IndexOf("px-", StringComparison.OrdinalIgnoreCase);
        if (pxIdx > 0 && pxIdx <= 6 && int.TryParse(lastSegment[..pxIdx], out _))
        {
            lastSegment = lastSegment[(pxIdx + 3)..];
        }

        // Normalize spaces vs underscores and case so Special:FilePath, Wikipedia thumb & Commons API dedupe 100%
        return lastSegment.Replace(' ', '_').Trim().ToLowerInvariant();
    }

    private static List<GalleryPhotoDto> BuildGallery(
        Place place,
        IReadOnlyList<GalleryPhotoDto> categoryPhotos,
        IReadOnlyList<GalleryPhotoDto> geosearchPhotos,
        WikiSummary? wikiCs,
        WikiSummary? wikiEn,
        ProducerWebMetadata? producerWeb,
        int maxPhotos)
    {
        var photos = new List<GalleryPhotoDto>();
        var seenKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        void TryAdd(GalleryPhotoDto photo)
        {
            if (photos.Count >= maxPhotos || string.IsNullOrWhiteSpace(photo.ImageUrl))
            {
                return;
            }

            var key = NormalizePhotoKey(photo.ImageUrl);
            if (!string.IsNullOrEmpty(key) && seenKeys.Add(key))
            {
                photos.Add(photo);
            }
        }

        if (!string.IsNullOrWhiteSpace(place.ImageUrl))
        {
            TryAdd(new GalleryPhotoDto(
                ImageUrl: place.ImageUrl,
                ThumbnailUrl: place.ImageUrl,
                Caption: place.NameCs,
                Author: string.IsNullOrWhiteSpace(place.ImageAuthor) ? "Wikimedia Commons" : place.ImageAuthor,
                License: string.IsNullOrWhiteSpace(place.ImageLicense) ? "Wikimedia Commons" : place.ImageLicense,
                SourceUrl: string.IsNullOrWhiteSpace(place.ImageSourceUrl) ? "https://commons.wikimedia.org/" : place.ImageSourceUrl,
                SourceLabel: "Wikidata / Commons"));
        }

        if (!string.IsNullOrWhiteSpace(producerWeb?.ImageUrl))
        {
            TryAdd(new GalleryPhotoDto(
                ImageUrl: producerWeb.ImageUrl,
                ThumbnailUrl: producerWeb.ImageUrl,
                Caption: place.NameCs,
                Author: place.NameCs,
                License: "Public website (OpenGraph / Schema.org)",
                SourceUrl: place.WebsiteUrl ?? producerWeb.ImageUrl,
                SourceLabel: "Official Website"));
        }

        // Prefer exact Wikimedia Commons category photos (P373) before nearby geosearch
        foreach (var photo in categoryPhotos)
        {
            TryAdd(photo);
        }

        if (!string.IsNullOrWhiteSpace(wikiCs?.ThumbnailUrl))
        {
            TryAdd(new GalleryPhotoDto(
                ImageUrl: wikiCs.ThumbnailUrl,
                ThumbnailUrl: wikiCs.ThumbnailUrl,
                Caption: place.NameCs,
                Author: "Wikipedie / Wikimedia Commons",
                License: "CC BY-SA",
                SourceUrl: place.WikipediaCsUrl ?? "https://cs.wikipedia.org/",
                SourceLabel: "Wikipedie CS"));
        }
        else if (!string.IsNullOrWhiteSpace(wikiEn?.ThumbnailUrl))
        {
            TryAdd(new GalleryPhotoDto(
                ImageUrl: wikiEn.ThumbnailUrl,
                ThumbnailUrl: wikiEn.ThumbnailUrl,
                Caption: place.NameEn,
                Author: "Wikipedia / Wikimedia Commons",
                License: "CC BY-SA",
                SourceUrl: place.WikipediaEnUrl ?? "https://en.wikipedia.org/",
                SourceLabel: "Wikipedia EN"));
        }

        foreach (var photo in geosearchPhotos)
        {
            TryAdd(photo);
        }

        return photos;
    }

    private static (string? Cs, string? En) BuildVanishedContext(Place place)
    {
        var isVanished = place.Category is "vanished-villages" or "vanished_village" || place.YearDissolved.HasValue;
        if (!isVanished)
        {
            return (null, null);
        }

        // Lipno reservoir region (1958-1959)
        if (place.Latitude < 48.77 && place.Longitude > 13.90 && place.Longitude < 14.28 && place.YearDissolved is >= 1955 and <= 1962)
        {
            return (
                "Osada zanikla v souvislosti s poválečným vysídlením pohraničí a zatopením údolí při napouštění vodní nádrže Lipno (1958–1959).",
                "This settlement vanished following post-1945 borderland displacement and the flooding of the Vltava valley for Lipno Reservoir (1958–1959).");
        }

        // Dobrá Voda / Boletice military training areas
        if ((place.Municipality?.Contains("Boletice", StringComparison.OrdinalIgnoreCase) ?? false) ||
            (place.Municipality?.Contains("Hartmanice", StringComparison.OrdinalIgnoreCase) ?? false) ||
            (place.Municipality?.Contains("Prášily", StringComparison.OrdinalIgnoreCase) ?? false))
        {
            return (
                "Obec byla po roce 1945 vysídlena a následně zlikvidována při vzniku vojenského výcvikového prostoru (Dobrá Voda / Boletice) a hraničního pásma.",
                "Depopulated after 1945 and subsequently demolished during the creation of Cold War military training areas (Dobrá Voda / Boletice) and the border zone.");
        }

        if (place.YearDissolved is >= 1945 and <= 1965)
        {
            return (
                $"Zánik kolem roku {place.YearDissolved} souvisel s poválečným vysídlením německého obyvatelstva a zřízením nepřístupného hraničního pásma (Železná opona).",
                $"Dissolved around {place.YearDissolved} due to the post-WWII expulsion of German inhabitants and the establishment of the restricted Iron Curtain border zone.");
        }

        return (
            "Zaniklá šumavská osada — domy byly postupně zbořeny v 50. letech 20. století; dnes po ní v krajině zůstávají kamenné základy, staré ovocné stromy a původní cesty patrné na historickém ortofotu a Lidaru.",
            "Vanished Šumava settlement — buildings were demolished in the 1950s; today stone foundations, old orchard trees, and historic roads remain visible on 1950s aerials and Lidar.");
    }

    private static List<TimelineEventDto> BuildTimeline(Place place, string? vanishedCs, string? vanishedEn, int minTimelineEvents)
    {
        var events = new List<TimelineEventDto>();

        if (place.YearFounded.HasValue)
        {
            events.Add(new TimelineEventDto(
                place.YearFounded.Value.ToString(CultureInfo.InvariantCulture),
                "První zmínka / založení",
                "First mention / founded",
                place.NameDe is not null ? $"Historický německý název: {place.NameDe}" : null,
                place.NameDe is not null ? $"Historical German name: {place.NameDe}" : null));
        }

        if (place.YearDissolved.HasValue)
        {
            events.Add(new TimelineEventDto(
                place.YearDissolved.Value.ToString(CultureInfo.InvariantCulture),
                "Zánik / vysídlení",
                "Dissolution / depopulation",
                vanishedCs,
                vanishedEn));
        }

        if (!string.IsNullOrWhiteSpace(place.NpuId))
        {
            events.Add(new TimelineEventDto(
                "NPÚ",
                "Zápis do Památkového katalogu ČR",
                "Listed in Czech National Heritage Catalog",
                $"Kulturní památka ČR evidovaná pod číslem {place.NpuId}.",
                $"Czech cultural monument registered under ID {place.NpuId}."));
        }

        // Only display a timeline when the place has enough genuine place-specific milestones
        return events.Count >= minTimelineEvents ? events : [];
    }

    private static List<SemanticFactDto> BuildSemanticFacts(Place place, WikidataDeepInfo? wdInfo)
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
            var eraCs = place.HistoricalEra
                .Replace("Gothic", "Gotika", StringComparison.OrdinalIgnoreCase)
                .Replace("Baroque", "Baroko", StringComparison.OrdinalIgnoreCase)
                .Replace("Renaissance", "Renesance", StringComparison.OrdinalIgnoreCase)
                .Replace("Medieval", "Středověk", StringComparison.OrdinalIgnoreCase)
                .Replace("Charles IV", "Karel IV.", StringComparison.OrdinalIgnoreCase)
                .Replace("Post-WWII", "Poválečné období", StringComparison.OrdinalIgnoreCase)
                .Replace("century", "století", StringComparison.OrdinalIgnoreCase)
                .Replace("since ", "od ", StringComparison.OrdinalIgnoreCase)
                .Replace("Founded ", "Založeno ", StringComparison.OrdinalIgnoreCase)
                .Replace("Dissolved ", "Zaniklo ", StringComparison.OrdinalIgnoreCase);

            var eraEn = place.HistoricalEra
                .Replace("Gotika", "Gothic", StringComparison.OrdinalIgnoreCase)
                .Replace("Baroko", "Baroque", StringComparison.OrdinalIgnoreCase)
                .Replace("Renesance", "Renaissance", StringComparison.OrdinalIgnoreCase)
                .Replace("Středověk", "Medieval", StringComparison.OrdinalIgnoreCase)
                .Replace("Karel IV.", "Charles IV", StringComparison.OrdinalIgnoreCase)
                .Replace("Zanikla ", "Dissolved ", StringComparison.OrdinalIgnoreCase)
                .Replace("Založeno ", "Founded ", StringComparison.OrdinalIgnoreCase)
                .Replace("zaniklo ", "dissolved ", StringComparison.OrdinalIgnoreCase)
                .Replace("od ", "since ", StringComparison.OrdinalIgnoreCase)
                .Replace("století", "century", StringComparison.OrdinalIgnoreCase)
                .Replace("Počátek ", "Early ", StringComparison.OrdinalIgnoreCase);
            facts.Add(new SemanticFactDto("Historické období", "Historical era", eraCs, eraEn));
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
                "Památkový katalog NPÚ (P762)",
                "NPÚ Heritage ID (P762)",
                place.NpuId,
                place.NpuId,
                $"https://pamatkovykatalog.cz/uskp/podle-relevance/1/seznam?hledej={Uri.EscapeDataString(place.NpuId)}"));
        }

        if (!string.IsNullOrWhiteSpace(place.WikidataQid))
        {
            facts.Add(new SemanticFactDto(
                "Identifikátor Wikidata",
                "Wikidata Entity",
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
            var (subCs, subEn) = KnowledgeGraphLoader.LocalizeOsmSubcategory(place.Subcategory, place.Category);
            var capCs = char.ToUpper(subCs[0], CultureInfo.CurrentCulture) + subCs[1..];
            var capEn = char.ToUpper(subEn[0], CultureInfo.InvariantCulture) + subEn[1..];
            facts.Add(new SemanticFactDto("Typ provozu (OSM)", "OSM Category", capCs, capEn));
        }

        if (!string.IsNullOrWhiteSpace(wdInfo?.Population))
        {
            facts.Add(new SemanticFactDto("Počet obyvatel (Wikidata)", "Population (Wikidata)", wdInfo.Population, wdInfo.Population));
        }

        if (!string.IsNullOrWhiteSpace(wdInfo?.AreaLabel))
        {
            facts.Add(new SemanticFactDto("Rozloha (Wikidata)", "Area (Wikidata)", wdInfo.AreaLabel, wdInfo.AreaLabel));
        }

        if (!string.IsNullOrWhiteSpace(wdInfo?.CommonsCategory))
        {
            var catUrl = $"https://commons.wikimedia.org/wiki/Category:{Uri.EscapeDataString(wdInfo.CommonsCategory.Replace(' ', '_'))}";
            facts.Add(new SemanticFactDto(
                "Fotoarchiv Wikimedia Commons",
                "Wikimedia Commons Category",
                wdInfo.CommonsCategory,
                wdInfo.CommonsCategory,
                catUrl));
        }

        var gps = $"{place.Latitude.ToString("F5", CultureInfo.InvariantCulture)}° N, {place.Longitude.ToString("F5", CultureInfo.InvariantCulture)}° E";
        facts.Add(new SemanticFactDto("GPS souřadnice", "GPS coordinates", gps, gps, GeoMath.BuildMapyCzDeepLink(place.Latitude, place.Longitude, place.NameCs)));

        return facts;
    }

    private static async Task<IReadOnlyList<GalleryPhotoDto>> FetchCommonsGalleryAsync(
        Place place,
        IAppCache cache,
        IHttpClientFactory httpClientFactory,
        AtlasOptions cfg,
        CancellationToken ct)
    {
        var latKey = place.Latitude.ToString("F4", CultureInfo.InvariantCulture);
        var lonKey = place.Longitude.ToString("F4", CultureInfo.InvariantCulture);
        var cacheKey = $"commons:gallery:v2:{latKey}:{lonKey}";

        return await cache.GetOrCreateAsync<IReadOnlyList<GalleryPhotoDto>>(
            cacheKey,
            async token =>
            {
                try
                {
                    var url = $"https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggsprimary=all&ggsnamespace=6&ggsradius={cfg.CommonsGeosearchRadiusMeters}&ggscoord={latKey}|{lonKey}&ggslimit=8&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&format=json";
                    return await FetchCommonsImageQueryAsync(url, place.NameCs, "Wikimedia Commons", httpClientFactory, cfg, token);
                }
                catch
                {
                    return Array.Empty<GalleryPhotoDto>();
                }
            },
            TimeSpan.FromHours(cfg.CacheDurationHours),
            ct);
    }

    private static async Task<IReadOnlyList<GalleryPhotoDto>> FetchCommonsCategoryPhotosAsync(
        string commonsCategory,
        string fallbackCaption,
        IAppCache cache,
        IHttpClientFactory httpClientFactory,
        AtlasOptions cfg,
        CancellationToken ct)
    {
        var normalized = commonsCategory.Trim();
        return await cache.GetOrCreateAsync<IReadOnlyList<GalleryPhotoDto>>(
            $"commons:cat:v1:{normalized.ToLowerInvariant()}",
            async token =>
            {
                try
                {
                    var catTitle = Uri.EscapeDataString($"Category:{normalized.Replace(' ', '_')}");
                    var url = $"https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle={catTitle}&gcmtype=file&gcmlimit=8&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&format=json";
                    return await FetchCommonsImageQueryAsync(url, fallbackCaption, "Wikimedia Commons (P373)", httpClientFactory, cfg, token);
                }
                catch
                {
                    return Array.Empty<GalleryPhotoDto>();
                }
            },
            TimeSpan.FromHours(cfg.CacheDurationHours),
            ct);
    }

    private static async Task<IReadOnlyList<GalleryPhotoDto>> FetchCommonsImageQueryAsync(
        string url,
        string fallbackCaption,
        string sourceLabel,
        IHttpClientFactory httpClientFactory,
        AtlasOptions cfg,
        CancellationToken token)
    {
        var client = httpClientFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(cfg.ExternalEnrichmentTimeoutSeconds);
        client.DefaultRequestHeaders.UserAgent.ParseAdd("PokladySumavy/1.0 (+https://poklady-sumavy.vercel.app)");

        using var resp = await client.GetAsync(url, token);
        if (!resp.IsSuccessStatusCode)
        {
            return Array.Empty<GalleryPhotoDto>();
        }

        using var doc = await JsonDocument.ParseAsync(await resp.Content.ReadAsStreamAsync(token), cancellationToken: token);
        if (!doc.RootElement.TryGetProperty("query", out var queryEl) ||
            !queryEl.TryGetProperty("pages", out var pagesEl))
        {
            return Array.Empty<GalleryPhotoDto>();
        }

        var list = new List<GalleryPhotoDto>();
        foreach (var page in pagesEl.EnumerateObject())
        {
            var val = page.Value;
            if (!val.TryGetProperty("imageinfo", out var infoArr) || infoArr.GetArrayLength() == 0)
            {
                continue;
            }

            var info = infoArr[0];
            var thumb = info.TryGetProperty("thumburl", out var tEl) ? tEl.GetString() : null;
            var full = info.TryGetProperty("url", out var uEl) ? uEl.GetString() : thumb;
            var descUrl = info.TryGetProperty("descriptionurl", out var dEl) ? dEl.GetString() : "https://commons.wikimedia.org/";
            var chosen = thumb ?? full;
            if (string.IsNullOrWhiteSpace(chosen))
            {
                continue;
            }

            // Skip non-photographic files (SVG maps, coats of arms, PDFs, audio)
            var lower = chosen.ToLowerInvariant();
            if (lower.EndsWith(".svg", StringComparison.Ordinal) ||
                lower.EndsWith(".pdf", StringComparison.Ordinal) ||
                lower.EndsWith(".ogg", StringComparison.Ordinal) ||
                lower.EndsWith(".webm", StringComparison.Ordinal))
            {
                continue;
            }

            var title = val.TryGetProperty("title", out var titleEl)
                ? (titleEl.GetString() ?? string.Empty).Replace("File:", string.Empty, StringComparison.OrdinalIgnoreCase)
                : fallbackCaption;
            var author = "Wikimedia Commons";
            var license = "CC BY-SA";

            if (info.TryGetProperty("extmetadata", out var meta))
            {
                if (meta.TryGetProperty("Artist", out var artEl) && artEl.TryGetProperty("value", out var artVal))
                {
                    var stripped = StripHtml(artVal.GetString() ?? string.Empty);
                    if (!string.IsNullOrWhiteSpace(stripped))
                    {
                        author = stripped.Length > 80 ? stripped[..80] : stripped;
                    }
                }

                if (meta.TryGetProperty("LicenseShortName", out var licEl) && licEl.TryGetProperty("value", out var licVal))
                {
                    var l = licVal.GetString();
                    if (!string.IsNullOrWhiteSpace(l))
                    {
                        license = l;
                    }
                }
            }

            list.Add(new GalleryPhotoDto(
                ImageUrl: chosen,
                ThumbnailUrl: chosen,
                Caption: Path.GetFileNameWithoutExtension(title).Replace('_', ' '),
                Author: author,
                License: license,
                SourceUrl: descUrl ?? "https://commons.wikimedia.org/",
                SourceLabel: sourceLabel));
        }

        return list;
    }

    private static async Task<WikidataDeepInfo?> FetchWikidataDeepClaimsAsync(
        string qid,
        IAppCache cache,
        IHttpClientFactory httpClientFactory,
        AtlasOptions cfg,
        CancellationToken ct)
    {
        if (!QidRegex().IsMatch(qid))
        {
            return null;
        }

        return await cache.GetOrCreateAsync<WikidataDeepInfo?>(
            $"wd:entity:v1:{qid}",
            async token =>
            {
                try
                {
                    var client = httpClientFactory.CreateClient();
                    client.Timeout = TimeSpan.FromSeconds(cfg.ExternalEnrichmentTimeoutSeconds);
                    client.DefaultRequestHeaders.UserAgent.ParseAdd("PokladySumavy/1.0 (+https://poklady-sumavy.vercel.app)");
                    var url = $"https://www.wikidata.org/wiki/Special:EntityData/{qid}.json";
                    using var resp = await client.GetAsync(url, token);
                    if (!resp.IsSuccessStatusCode)
                    {
                        return null;
                    }

                    using var doc = await JsonDocument.ParseAsync(await resp.Content.ReadAsStreamAsync(token), cancellationToken: token);
                    if (!doc.RootElement.TryGetProperty("entities", out var entities) ||
                        !entities.TryGetProperty(qid, out var entity) ||
                        !entity.TryGetProperty("claims", out var claims))
                    {
                        return null;
                    }

                    var commonsCategory = ExtractWikidataStringClaim(claims, "P373");
                    var population = ExtractWikidataPopulationClaim(claims);
                    var area = ExtractWikidataAreaClaim(claims);
                    return new WikidataDeepInfo(commonsCategory, population, area);
                }
                catch
                {
                    return null;
                }
            },
            TimeSpan.FromHours(cfg.CacheDurationHours),
            ct);
    }

    private static string? ExtractWikidataStringClaim(JsonElement claims, string propertyId)
    {
        if (!claims.TryGetProperty(propertyId, out var arr) || arr.ValueKind != JsonValueKind.Array || arr.GetArrayLength() == 0)
        {
            return null;
        }

        var first = arr[0];
        if (first.TryGetProperty("mainsnak", out var snak) &&
            snak.TryGetProperty("datavalue", out var dv) &&
            dv.TryGetProperty("value", out var val) &&
            val.ValueKind == JsonValueKind.String)
        {
            return val.GetString();
        }

        return null;
    }

    private static string? ExtractWikidataPopulationClaim(JsonElement claims)
    {
        if (!TryExtractWikidataQuantity(claims, "P1082", out var num, out _))
        {
            return null;
        }

        return Math.Round(num).ToString("N0", CultureInfo.InvariantCulture);
    }

    private static string? ExtractWikidataAreaClaim(JsonElement claims)
    {
        if (!TryExtractWikidataQuantity(claims, "P2046", out var num, out var unitUri))
        {
            return null;
        }

        var unitQid = unitUri?.Split('/').LastOrDefault();
        return unitQid switch
        {
            "Q712226" => $"{FormatQuantity(num)} km²",
            "Q35852" => $"{FormatQuantity(num)} ha",
            "Q25343" when num >= 10_000m => $"{FormatQuantity(num / 10_000m)} ha",
            "Q25343" => $"{FormatQuantity(num)} m²",
            _ => null,
        };
    }

    private static bool TryExtractWikidataQuantity(JsonElement claims, string propertyId, out decimal amount, out string? unitUri)
    {
        amount = 0;
        unitUri = null;
        if (!claims.TryGetProperty(propertyId, out var arr) || arr.ValueKind != JsonValueKind.Array || arr.GetArrayLength() == 0)
        {
            return false;
        }

        var first = arr[0];
        if (first.TryGetProperty("mainsnak", out var snak) &&
            snak.TryGetProperty("datavalue", out var dv) &&
            dv.TryGetProperty("value", out var val) &&
            val.TryGetProperty("amount", out var amtEl))
        {
            var raw = amtEl.GetString()?.TrimStart('+');
            if (decimal.TryParse(raw, NumberStyles.Any, CultureInfo.InvariantCulture, out amount))
            {
                unitUri = val.TryGetProperty("unit", out var uEl) ? uEl.GetString() : null;
                return true;
            }
        }

        return false;
    }

    private static string FormatQuantity(decimal num) =>
        num >= 100 ? Math.Round(num).ToString("N0", CultureInfo.InvariantCulture) : num.ToString("0.##", CultureInfo.InvariantCulture);

    private static async Task<ProducerWebMetadata?> FetchProducerWebsiteCachedAsync(
        string websiteUrl,
        IAppCache cache,
        AtlasOptions cfg,
        CancellationToken ct)
    {
        return await cache.GetOrCreateAsync<ProducerWebMetadata?>(
            $"producer:web:v2:{websiteUrl.ToLowerInvariant()}",
            async token =>
            {
                try
                {
                    return await ProducerWebsiteEnrichmentSource.FetchPublicWebsiteMetadataAsync(
                        websiteUrl,
                        TimeSpan.FromSeconds(cfg.ExternalEnrichmentTimeoutSeconds),
                        token);
                }
                catch
                {
                    return null;
                }
            },
            TimeSpan.FromHours(cfg.CacheDurationHours),
            ct);
    }

    private static async Task<IReadOnlyList<RelatedPersonDto>> FetchRelatedPeopleAsync(
        string qid,
        IAppCache cache,
        IHttpClientFactory httpClientFactory,
        AtlasOptions cfg,
        CancellationToken ct)
    {
        if (!QidRegex().IsMatch(qid))
        {
            return [];
        }

        return await cache.GetOrCreateAsync<IReadOnlyList<RelatedPersonDto>>(
            $"wd:people:v1:{qid}",
            async token =>
            {
                try
                {
                    var sparql = $$"""
SELECT DISTINCT ?person ?personLabelCs ?personLabelEn ?descCs ?descEn ?prop ?img ?birth ?death ?wikiCs ?wikiEn WHERE {
  { ?person wdt:P19 wd:{{qid}} . BIND("P19" AS ?prop) }
  UNION { ?person wdt:P20 wd:{{qid}} . BIND("P20" AS ?prop) }
  UNION { ?person wdt:P551 wd:{{qid}} . BIND("P551" AS ?prop) }
  UNION { ?person wdt:P937 wd:{{qid}} . BIND("P937" AS ?prop) }
  UNION { wd:{{qid}} wdt:P112 ?person . BIND("P112" AS ?prop) }
  UNION { wd:{{qid}} wdt:P84 ?person . BIND("P84" AS ?prop) }
  ?person wdt:P31 wd:Q5 .
  OPTIONAL { ?person rdfs:label ?personLabelCs . FILTER(LANG(?personLabelCs) = "cs") }
  OPTIONAL { ?person rdfs:label ?personLabelEn . FILTER(LANG(?personLabelEn) = "en") }
  OPTIONAL { ?person schema:description ?descCs . FILTER(LANG(?descCs) = "cs") }
  OPTIONAL { ?person schema:description ?descEn . FILTER(LANG(?descEn) = "en") }
  OPTIONAL { ?person wdt:P18 ?img . }
  OPTIONAL { ?person wdt:P569 ?birth . }
  OPTIONAL { ?person wdt:P570 ?death . }
  OPTIONAL { ?wikiCs schema:about ?person ; schema:isPartOf <https://cs.wikipedia.org/> . }
  OPTIONAL { ?wikiEn schema:about ?person ; schema:isPartOf <https://en.wikipedia.org/> . }
}
LIMIT 8
""";
                    var url = "https://query.wikidata.org/sparql?format=json&query=" + Uri.EscapeDataString(sparql);
                    var client = httpClientFactory.CreateClient();
                    client.Timeout = TimeSpan.FromSeconds(cfg.ExternalEnrichmentTimeoutSeconds);
                    client.DefaultRequestHeaders.UserAgent.ParseAdd("PokladySumavy/1.0 (+https://poklady-sumavy.vercel.app)");

                    using var resp = await client.GetAsync(url, token);
                    if (!resp.IsSuccessStatusCode)
                    {
                        return Array.Empty<RelatedPersonDto>();
                    }

                    using var doc = await JsonDocument.ParseAsync(await resp.Content.ReadAsStreamAsync(token), cancellationToken: token);
                    if (!doc.RootElement.TryGetProperty("results", out var resEl) ||
                        !resEl.TryGetProperty("bindings", out var bindings))
                    {
                        return Array.Empty<RelatedPersonDto>();
                    }

                    var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                    var list = new List<RelatedPersonDto>();
                    foreach (var b in bindings.EnumerateArray())
                    {
                        var personUri = GetBinding(b, "person");
                        if (string.IsNullOrWhiteSpace(personUri))
                        {
                            continue;
                        }

                        var pQid = personUri.Split('/').Last();
                        if (!seen.Add(pQid))
                        {
                            continue;
                        }

                        var nameCs = GetBinding(b, "personLabelCs") ?? GetBinding(b, "personLabelEn");
                        if (string.IsNullOrWhiteSpace(nameCs))
                        {
                            continue;
                        }

                        var nameEn = GetBinding(b, "personLabelEn") ?? nameCs;
                        var prop = GetBinding(b, "prop") ?? "P551";
                        var (relCs, relEn) = prop switch
                        {
                            "P19" => ("Narodil(a) se zde (P19)", "Born here (P19)"),
                            "P20" => ("Zemřel(a) zde (P20)", "Died here (P20)"),
                            "P937" => ("Působil(a) zde (P937)", "Worked here (P937)"),
                            "P112" => ("Zakladatel místa (P112)", "Founder (P112)"),
                            "P84" => ("Architekt / stavitel (P84)", "Architect / builder (P84)"),
                            _ => ("Žil(a) v tomto místě (P551)", "Lived here (P551)"),
                        };

                        var rawImg = GetBinding(b, "img");
                        string? thumb = null;
                        if (!string.IsNullOrWhiteSpace(rawImg))
                        {
                            var normalized = rawImg.Replace("http://", "https://", StringComparison.OrdinalIgnoreCase);
                            thumb = $"{normalized.Split('?')[0]}?width=240";
                        }

                        list.Add(new RelatedPersonDto(
                            WikidataQid: pQid,
                            NameCs: nameCs,
                            NameEn: nameEn,
                            RelationCs: relCs,
                            RelationEn: relEn,
                            DescriptionCs: GetBinding(b, "descCs"),
                            DescriptionEn: GetBinding(b, "descEn"),
                            ImageUrl: thumb,
                            WikipediaUrl: GetBinding(b, "wikiCs") ?? GetBinding(b, "wikiEn") ?? $"https://www.wikidata.org/wiki/{pQid}",
                            BirthYear: ParseBindingYear(GetBinding(b, "birth")),
                            DeathYear: ParseBindingYear(GetBinding(b, "death"))));
                    }

                    return list;
                }
                catch
                {
                    return Array.Empty<RelatedPersonDto>();
                }
            },
            TimeSpan.FromHours(cfg.CacheDurationHours),
            ct);
    }

    private static string? GetBinding(JsonElement row, string key) =>
        row.TryGetProperty(key, out var el) && el.TryGetProperty("value", out var v) ? v.GetString() : null;

    private static int? ParseBindingYear(string? iso) =>
        !string.IsNullOrWhiteSpace(iso) && iso.Length >= 4 && int.TryParse(iso[..4], out var y) ? y : null;

    private static string StripHtml(string html) =>
        HtmlTagRegex().Replace(html, string.Empty).Trim();

    private static async Task<WikiSummary?> FetchWikipediaSummaryAsync(
        string wikipediaUrl,
        string lang,
        IAppCache cache,
        IHttpClientFactory httpClientFactory,
        AtlasOptions cfg,
        CancellationToken ct)
    {
        var title = ExtractWikiTitle(wikipediaUrl);
        if (string.IsNullOrWhiteSpace(title))
        {
            return null;
        }

        return await cache.GetOrCreateAsync(
            $"wiki:summary:v2:{lang}:{title}",
            async token =>
            {
                try
                {
                    var client = httpClientFactory.CreateClient();
                    client.Timeout = TimeSpan.FromSeconds(cfg.ExternalEnrichmentTimeoutSeconds);
                    client.DefaultRequestHeaders.UserAgent.ParseAdd("PokladySumavy/1.0 (+https://poklady-sumavy.vercel.app)");
                    var apiUrl = $"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{Uri.EscapeDataString(title)}";
                    using var resp = await client.GetAsync(apiUrl, token);
                    if (!resp.IsSuccessStatusCode)
                    {
                        return null;
                    }

                    using var doc = await JsonDocument.ParseAsync(await resp.Content.ReadAsStreamAsync(token), cancellationToken: token);
                    var extract = doc.RootElement.TryGetProperty("extract", out var extEl) ? extEl.GetString() : null;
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

    private static string? ExtractWikiTitle(string url)
    {
        const string marker = "/wiki/";
        var idx = url.IndexOf(marker, StringComparison.OrdinalIgnoreCase);
        if (idx < 0)
        {
            return null;
        }

        return Uri.UnescapeDataString(url[(idx + marker.Length)..].Split('#')[0].Split('?')[0]);
    }

    [GeneratedRegex("^Q[0-9]+$")]
    private static partial Regex QidRegex();

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex HtmlTagRegex();

    private sealed record WikiSummary(string? Extract, string? ThumbnailUrl);

    private sealed record WikidataDeepInfo(string? CommonsCategory, string? Population, string? AreaLabel);
}
