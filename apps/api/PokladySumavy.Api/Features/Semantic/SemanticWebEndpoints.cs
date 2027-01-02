using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.Caching;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Semantic;

public sealed record SemanticNodeDto(
    string Id,
    string SlugCs,
    string SlugEn,
    string NameCs,
    string NameEn,
    string? NameDe,
    string Category,
    string? WikidataQid,
    string? Municipality,
    int? ElevationM,
    string ImageUrl);

public sealed record SemanticEdgeDto(
    string Predicate,
    string LabelCs,
    string LabelEn,
    string LabelDe);

public sealed record SemanticPathResponse(
    bool Found,
    int Hops,
    IReadOnlyList<SemanticNodeDto> Nodes,
    IReadOnlyList<SemanticEdgeDto> Edges);

public sealed record SemanticGraphPlaceDto(
    string SlugCs,
    string SlugEn,
    string NameCs,
    string NameEn,
    string? NameDe,
    string Category,
    string? Municipality,
    int? ElevationM,
    int? YearFounded,
    int? YearDissolved,
    string ImageUrl,
    string RelationCs,
    string RelationEn,
    string RelationDe,
    IReadOnlyList<string> SharedHubIds);

public sealed record SemanticGraphHubDto(
    string Id,
    string Type,
    string TitleCs,
    string TitleEn,
    string TitleDe,
    string SubtitleCs,
    string SubtitleEn,
    string SubtitleDe,
    string DescriptionCs,
    string DescriptionEn,
    string DescriptionDe,
    string Period,
    string? WikidataQid,
    IReadOnlyList<SemanticGraphPlaceDto> Places);

public sealed record SemanticGraphResponse(
    int TotalHubs,
    int TotalConnections,
    IReadOnlyList<SemanticGraphHubDto> Hubs);

public sealed record EntityGraphCenterDto(
    string SlugCs,
    string SlugEn,
    string NameCs,
    string NameEn,
    string? NameDe,
    string Category,
    string? Municipality,
    int? ElevationM,
    int? YearFounded,
    int? YearDissolved,
    string ImageUrl,
    string SummaryCs,
    string SummaryEn);

public sealed record EntityGraphNodeDto(
    string Id,
    string Kind,
    string? SlugCs,
    string? SlugEn,
    string? HubId,
    string NameCs,
    string NameEn,
    string? NameDe,
    string Category,
    string? Municipality,
    int? ElevationM,
    string ImageUrl,
    string RelationCs,
    string RelationEn,
    string RelationDe,
    string? ParentId);

public sealed record EntityEgoGraphResponse(
    EntityGraphCenterDto Center,
    IReadOnlyList<EntityGraphNodeDto> Layer1,
    IReadOnlyList<EntityGraphNodeDto> Layer2);

public sealed record SemanticCollectionItemDto(
    string SlugCs,
    string SlugEn,
    string NameCs,
    string NameEn,
    string? NameDe,
    string Category,
    string? WikidataQid,
    string? FactCs,
    string? FactEn,
    string? FactDe,
    string ImageUrl);

public sealed record SemanticCollectionDto(
    string Id,
    string RdfPredicate,
    string TitleCs,
    string TitleEn,
    string TitleDe,
    string DescriptionCs,
    string DescriptionEn,
    string DescriptionDe,
    int TotalMatchingCount,
    IReadOnlyList<SemanticCollectionItemDto> Items);

public sealed record SemanticCollectionsResponse(
    int TotalTriplesEstimate,
    int TotalLinkedWikidataEntities,
    int TotalOsmEntities,
    IReadOnlyList<SemanticCollectionDto> Collections);

public sealed class SemanticWebEndpoints : IEndpoint
{
    private static readonly TimeSpan _collectionsCacheDuration = TimeSpan.FromMinutes(30);

    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        // 1. 5-Star Linked Open Data JSON-LD export for any Šumava entity
        app.MapGet("/api/v1/places/{slug}/linked-data", async (
            string slug,
            AppDbContext db,
            HttpContext http,
            CancellationToken ct) =>
        {
            var normalized = slug.Trim().ToLowerInvariant();
            var place = await db.Places
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    p => p.SlugCs == normalized || p.SlugEn == normalized || p.WikidataQid == slug,
                    ct);

            if (place is null)
            {
                return Results.NotFound(new { error = "Place not found" });
            }

            var baseUrl = "https://poklady-sumavy.vercel.app";
            var sameAs = new List<string>();
            if (!string.IsNullOrWhiteSpace(place.WikidataQid))
            {
                sameAs.Add($"https://www.wikidata.org/entity/{place.WikidataQid}");
            }

            if (!string.IsNullOrWhiteSpace(place.WebsiteUrl))
            {
                sameAs.Add(place.WebsiteUrl);
            }

            if (!string.IsNullOrWhiteSpace(place.NpuId))
            {
                sameAs.Add($"https://pamatkovykatalog.cz/uskp/podle-relevance/1/seznam?katCislo={Uri.EscapeDataString(place.NpuId)}");
            }

            var labels = new List<object>
            {
                new Dictionary<string, string> { ["@language"] = "cs", ["@value"] = place.NameCs },
                new Dictionary<string, string> { ["@language"] = "en", ["@value"] = place.NameEn },
            };
            if (!string.IsNullOrWhiteSpace(place.NameDe))
            {
                labels.Add(new Dictionary<string, string> { ["@language"] = "de", ["@value"] = place.NameDe });
            }

            var hasOsm = !string.IsNullOrWhiteSpace(place.OsmId);
            var hasWikidata = !string.IsNullOrWhiteSpace(place.WikidataQid);
            var dataSource = hasOsm && hasWikidata
                ? "OpenStreetMap & Wikidata"
                : hasOsm
                    ? "OpenStreetMap"
                    : hasWikidata
                        ? "Wikidata"
                        : "Poklady Šumavy";
            var dataLicense = hasOsm
                ? "https://opendatacommons.org/licenses/odbl/1-0/"
                : hasWikidata
                    ? "https://creativecommons.org/publicdomain/zero/1.0/"
                    : "https://creativecommons.org/licenses/by-sa/4.0/";

            var doc = new Dictionary<string, object?>
            {
                ["@context"] = new Dictionary<string, string>
                {
                    ["schema"] = "https://schema.org/",
                    ["owl"] = "http://www.w3.org/2002/07/owl#",
                    ["wd"] = "http://www.wikidata.org/entity/",
                    ["wdt"] = "http://www.wikidata.org/prop/direct/",
                    ["geo"] = "http://www.w3.org/2003/01/geo/wgs84_pos#",
                    ["dcterms"] = "http://purl.org/dc/terms/",
                },
                ["@id"] = $"{baseUrl}/cs/places/{place.SlugCs}",
                ["@type"] = place.Kind is PlaceKind.Farm or PlaceKind.Craft
                    ? new[] { "schema:LocalBusiness", "schema:Place" }
                    : new[] { "schema:TouristAttraction", "schema:Place" },
                ["schema:name"] = labels,
                ["schema:description"] = new[]
                {
                    new Dictionary<string, string> { ["@language"] = "cs", ["@value"] = place.SummaryCs },
                    new Dictionary<string, string> { ["@language"] = "en", ["@value"] = place.SummaryEn },
                },
                ["geo:lat"] = place.Latitude,
                ["geo:long"] = place.Longitude,
                ["schema:elevation"] = place.ElevationM.HasValue ? $"{place.ElevationM.Value} m" : null,
                ["wdt:P131"] = place.Municipality,
                ["wdt:P31"] = place.Category,
                ["wdt:P571"] = place.YearFounded,
                ["wdt:P576"] = place.YearDissolved,
                ["wdt:P762"] = place.NpuId,
                ["owl:sameAs"] = sameAs,
                ["dcterms:source"] = dataSource,
                ["dcterms:license"] = dataLicense,
            };

            var json = JsonSerializer.Serialize(doc, new JsonSerializerOptions { WriteIndented = true });
            http.Response.Headers.CacheControl = "public, max-age=3600";
            return Results.Text(json, "application/ld+json; charset=utf-8");
        })
        .WithName("GetPlaceLinkedData")
        .WithTags("Semantic")
        .Produces(StatusCodes.Status200OK);

        // 2. Live RDF Thematic Collections
        app.MapGet("/api/v1/semantic/collections", async (
            AppDbContext db,
            IAppCache cache,
            CancellationToken ct) =>
        {
            var result = await cache.GetOrCreateAsync(
                "semantic:collections:v1",
                async token => await BuildCollectionsAsync(db, token),
                _collectionsCacheDuration,
                ct);

            return Results.Ok(result);
        })
        .WithName("GetSemanticCollections")
        .WithTags("Semantic")
        .Produces<SemanticCollectionsResponse>(StatusCodes.Status200OK);

        // 3. WikiSpojka — Semantic RDF Pathfinder between any two Šumava places
        app.MapGet("/api/v1/semantic/path", async (
            string from,
            string to,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var fromKey = from.Trim().ToLowerInvariant();
            var toKey = to.Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(fromKey) || string.IsNullOrWhiteSpace(toKey))
            {
                return Results.BadRequest(new { error = "Both 'from' and 'to' slugs are required." });
            }

            var result = await FindSemanticPathAsync(db, fromKey, toKey, ct);
            return Results.Ok(result);
        })
        .WithName("FindSemanticPath")
        .WithTags("Semantic")
        .Produces<SemanticPathResponse>(StatusCodes.Status200OK);

        // 4. Rich Knowledge Graph Explorer — People, Films & Books, Historical Events, Crafts, Architecture & Nature
        app.MapGet("/api/v1/semantic/graph", async (
            AppDbContext db,
            IAppCache cache,
            CancellationToken ct) =>
        {
            var graph = await cache.GetOrCreateAsync(
                "semantic:graph:v4",
                async token => await BuildKnowledgeGraphAsync(db, token),
                TimeSpan.FromHours(24),
                ct);

            return Results.Ok(graph);
        })
        .WithName("GetSemanticKnowledgeGraph")
        .WithTags("Semantic")
        .Produces<SemanticGraphResponse>(StatusCodes.Status200OK);

        // 5. Dynamic 2-layer ego-graph for ANY of the 33,900+ entities in PostgreSQL
        app.MapGet("/api/v1/semantic/entity/{slug}", async (
            string slug,
            AppDbContext db,
            IAppCache cache,
            CancellationToken ct) =>
        {
            var normalized = slug.Trim().ToLowerInvariant();
            var ego = await cache.GetOrCreateAsync(
                $"semantic:entity:v1:{normalized}",
                async token => await BuildEntityEgoGraphAsync(normalized, db, cache, token),
                TimeSpan.FromHours(6),
                ct);

            return ego is null
                ? Results.NotFound(new { error = "Entity not found" })
                : Results.Ok(ego);
        })
        .WithName("GetSemanticEntityGraph")
        .WithTags("Semantic")
        .Produces<EntityEgoGraphResponse>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status404NotFound);
    }

    private sealed record HubBlueprint(
        string Id,
        string Type,
        string TitleCs,
        string TitleEn,
        string TitleDe,
        string SubtitleCs,
        string SubtitleEn,
        string SubtitleDe,
        string DescriptionCs,
        string DescriptionEn,
        string DescriptionDe,
        string Period,
        string? WikidataQid,
        string RelationCs,
        string RelationEn,
        string RelationDe,
        string[] NameKeywords,
        string[]? CategoryFilter = null,
        int MaxPlaces = 10);

    private static async Task<SemanticGraphResponse> BuildKnowledgeGraphAsync(
        AppDbContext db,
        CancellationToken ct)
    {
        var blueprints = new HubBlueprint[]
        {
            new("karel-iv", "person",
                "Karel IV.", "Charles IV", "Karl IV.",
                "Český král a císař · zakladatel hradu Kašperk", "King of Bohemia & Emperor · Founder of Kašperk", "König von Böhmen & Kaiser · Gründer von Kašperk",
                "V roce 1356 nechal postavit hrad Kašperk na ochranu zlatých dolů a Zlaté stezky do Bavorska.",
                "In 1356 he built Kašperk Castle to guard the gold mines and the Golden Trail trade route to Bavaria.",
                "1356 ließ er die Burg Kašperk zum Schutz der Goldbergwerke und des Goldenen Steigs nach Bayern errichten.",
                "1316–1378", "Q155596",
                "založil nebo ochraňoval na Zlaté stezce", "founded or guarded along the Golden Trail", "gegründet oder am Goldenen Steig geschützt",
                ["Kašperk", "Kašperské Hory", "Prachatice", "Volary", "Vimperk", "Rejštejn", "Sušice", "Kvilda"]),
            new("karel-klostermann", "person",
                "Karel Klostermann", "Karel Klostermann", "Karel Klostermann",
                "Spisovatel Šumavy · kronikář lesních samot", "Writer of Šumava · Chronicler of forest settlements", "Schriftsteller des Böhmerwalds",
                "Ve svých románech zachytil drsný život šumavských dřevorubců, sklářů a horských osad v okolí Srní, Modravy a Kašperských Hor.",
                "Captured the rugged life of Šumava glassmakers, loggers, and mountain settlements around Srní, Modrava, and Kašperské Hory.",
                "Schilderte das raue Leben der Glasmacher, Holzfäller und Bergsiedlungen rund um Srní, Modrava und Kašperské Hory.",
                "1848–1923", "Q1395434",
                "místo působení a dějiště románů", "life & literary setting", "Lebens- und Romanschauplatz",
                ["Srní", "Modrava", "Kašperské Hory", "Rejštejn", "Antýgl", "Rokyta", "Vydra", "Kvilda", "Bučina", "Javorník"]),
            new("adalbert-stifter", "person",
                "Adalbert Stifter", "Adalbert Stifter", "Adalbert Stifter",
                "Básník Šumavy · rodák z Horní Plané", "Poet of the Bohemian Forest · Born in Horní Planá", "Dichter des Böhmerwaldes · Geboren in Oberplan",
                "Proslavil šumavskou krajinu kolem Horní Plané, Plešného jezera a Vítkova Hrádku v evropské literatuře 19. století.",
                "Made the landscapes around Horní Planá, Plešné Lake, and Vítkův Hrádek famous across 19th-century European literature.",
                "Machte die Landschaften rund um Oberplan, Plöckensteinsee und Wittinghausen in der europäischen Literatur berühmt.",
                "1805–1868", "Q168635",
                "rodiště a inspirace básnického díla", "birthplace & literary inspiration", "Geburtsort & dichterische Inspiration",
                ["Horní Planá", "Plešné jezero", "Plechý", "Vítkův", "Lipno", "Frymburk", "Černá v Pošumaví", "Nová Pec"]),
            new("josef-vachal", "person",
                "Josef Váchal", "Josef Váchal", "Josef Váchal",
                "Malíř a grafik · Šumava umírající a romantická", "Painter & printmaker · Dying and Romantic Šumava", "Maler & Grafiker · Sterbender Böhmerwald",
                "V roce 1931 vytvořil monumentální dřevoryty šumavských jezer, pralesů a ztracených samot v okolí Železné Rudy a Prášil.",
                "Created monumental 1931 woodcuts of Šumava's glacial lakes, old-growth forests, and remote hamlets.",
                "Schuf 1931 monumentale Holzschnitte der Böhmerwaldseen, Urwälder und einsamen Weiler.",
                "1884–1969", "Q721330",
                "zobrazil ve svých dřevorytech a obrazech", "depicted in woodcuts & paintings", "in Holzschnitten & Gemälden dargestellt",
                ["Černé jezero", "Čertovo jezero", "Prášily", "Prášilské jezero", "Železná Ruda", "Laka", "Poledník", "Pancíř"]),
            new("rozmberkove", "person",
                "Páni z Rožmberka", "House of Rosenberg", "Herren von Rosenberg",
                "Nejmocnější jihočeský šlechtický rod", "Most powerful South Bohemian noble dynasty", "Mächtigstes südböhmisches Adelsgeschlecht",
                "Po staletí formovali jižní Šumavu: zakládali hrady, kláštery, města a obchodní stezky od Vyššího Brodu po Český Krumlov.",
                "Shaped southern Šumava for centuries, founding castles, monasteries, and trade towns from Vyšší Brod to Český Krumlov.",
                "Prägten den südlichen Böhmerwald über Jahrhunderte durch Burgen, Klöster und Handelsstädte.",
                "1250–1611", "Q682595",
                "panství a památka rodu Rožmberků", "Rosenberg estate & heritage", "Herrschaft & Erbe der Rosenberger",
                ["Rožmberk", "Vyšší Brod", "Vítkův", "Český Krumlov", "Frymburk", "Prachatice", "Volary", "Zlatá Koruna"]),
            new("schwarzenbergove", "person",
                "Schwarzenbergové & Josef Rosenauer", "House of Schwarzenberg & J. Rosenauer", "Schwarzenberger & Josef Rosenauer",
                "Stavitelé plavebního kanálu a ochránci pralesa", "Builders of the timber canal & forest protectors", "Erbauer des Schwemmkanals & Urwaldschützer",
                "Vybudovali technický unikát Schwarzenberský plavební kanál a v roce 1858 založili rezervaci Boubínský prales.",
                "Built the engineering marvel of the Schwarzenberg Timber Canal and founded the Boubín Primeval Forest reserve in 1858.",
                "Erbauten den Schwarzenbergschen Schwemmkanal und gründeten 1858 das Urwaldreservat Boubín.",
                "1719–1947", "Q163751",
                "technické a lesnické dědictví panství", "engineering & forestry heritage", "technisches & forstliches Erbe",
                ["Schwarzenberský", "Boubín", "Vimperk", "Lenora", "Jelení", "Nová Pec", "Kubova Huť", "Chlum"]),
            new("kral-sumavy", "culture",
                "Král Šumavy (1959)", "King of Šumava (1959)", "Der König des Böhmerwalds (1959)",
                "Kultovní film Karla Kachyni o převaděčích přes hranici", "Cult Czech film about Iron Curtain border guides", "Kultfilm über Grenzschmuggler im Böhmerwald",
                "Natáčel se přímo v divoké krajině šumavských slatí, Kvildy a Vydry — připomíná dramatickou poválečnou historii pohraničí.",
                "Filmed across the wild peat bogs of Kvilda, Jezerní slať, and the Vydra valley, capturing dramatic post-war border history.",
                "Gedreht in den Mooren rund um Kvilda und im Vydra-Tal — ein Zeugnis der dramatischen Nachkriegsgrenze.",
                "1959", "Q12031652",
                "místo natáčení filmu", "film location", "Filmdrehort",
                ["Kvilda", "Jezerní slať", "Bučina", "Vydra", "Antýgl", "Modrava", "Horská Kvilda", "Srní"]),
            new("kral-sumavy-serial", "culture",
                "Král Šumavy: Fantom temného kraje", "King of Šumava (TV Series)", "Der König des Böhmerwalds (Serie)",
                "Moderní minisérie Davida Ondříčka o skutečném převaděči Josefu Hasilovi", "Modern Czech series by David Ondříček about real-life guide Josef Hasil", "Moderne Miniserie über den Fluchthelfer Josef Hasil",
                "Třídílná i navazující televizní adaptace podle knihy Davida Jana Žáka Návrat Krále Šumavy přibližuje skutečný příběh Josefa Hasila, který převáděl lidi přes hranici na Volarsku a v okolí Českých Žlebů.",
                "Modern TV adaptation based on David Jan Žák's book telling the true story of Josef Hasil, who guided refugees across the Šumava borderlands around České Žleby, Volary, and Stožec.",
                "Moderne TV-Adaption über das wahre Leben von Josef Hasil im Grenzgebiet um České Žleby, Volary und Stožec.",
                "2022–2025", "Q115678471",
                "lokace seriálu & příběh J. Hasila", "series location & Hasil story", "Drehort & Geschichte J. Hasils",
                ["České Žleby", "Volary", "Stožec", "Nové Údolí", "Soumarský Most", "Lenora", "Kvilda", "Bučina", "Prášily"]),
            new("vltava-lipno", "nature",
                "Teplá & Studená Vltava a Lipno", "Upper Vltava & Lipno Lake", "Warme & Kalte Moldau und Lipno",
                "Prameniště nejdelší české řeky a šumavské moře", "Source of the longest Czech river & Šumava reservoir", "Quellgebiet der Moldau & Lipno-Stausee",
                "Od pramenů pod Černou horou přes Kvildské pláně, Mrtvý luh a Novou Pec až k vodní nádrži Lipno, která zaplavila několik starých šumavských osad.",
                "From the springs beneath Černá hora through Kvilda, Mrtvý luh, and Nová Pec to Lipno Reservoir, which submerged several historic Šumava settlements.",
                "Von den Quellen unter dem Černá hora über Kvilda und Nová Pec bis zum Lipno-Stausee.",
                "Právě teď · 1959", "Q11207",
                "povodí Vltavy & Lipna", "Vltava & Lipno basin", "Moldau- & Lipno-Gebiet",
                ["Pramen Vltavy", "Kvilda", "Borová Lada", "Lenora", "Soumarský Most", "Nová Pec", "Horní Planá", "Frymburk", "Lipno"]),
            new("sumavske-pivovary", "craft",
                "Šumavské pivovary & lokální řemesla", "Šumava Breweries & Local Crafts", "Böhmerwald-Brauereien & Handwerk",
                "Tradice horských pivovarů, pekáren a hospodářství", "Tradition of mountain breweries, bakeries & farms", "Tradition der Bergbrauereien, Bäckereien & Höfe",
                "Od středověkých klášterních a vrchnostenských pivovarů až po dnešní horské minipivovary, farmy a řemeslníky, kteří udržují živou šumavskou ekonomiku.",
                "From historic estate breweries to modern mountain microbreweries, family farms, and artisans keeping Šumava's local craft alive.",
                "Von historischen Herrschaftsbrauereien bis zu heutigen Berg-Mikrobrauereien und Familienhöfen.",
                "16. stol. – dnes", null,
                "tradice řemesla & lokální výroba", "craft & local producer", "Handwerk & regionale Produktion",
                ["Modrava", "Kvilda", "Kout na Šumavě", "Vimperk", "Sušice", "Kašperské Hory", "Železná Ruda", "Volary"],
                CategoryFilter: ["brewery", "breweries", "farm_shop", "farms", "bakery", "bakeries", "craft", "crafts"], MaxPlaces: 8),
            new("policie-modrava", "culture",
                "Policie Modrava", "Policie Modrava", "Policie Modrava",
                "Oblíbený televizní seriál ze srdce Šumavy", "Popular Czech TV series set in the heart of Šumava", "Beliebte TV-Serie aus dem Herzen des Böhmerwalds",
                "Představil statisícům diváků autentická šumavská městečka, samoty, horské silnice i místní řemeslníky v okolí Kašperských Hor a Modravy.",
                "Showcased authentic Šumava mountain towns, valleys, and local craftspeople around Kašperské Hory, Srní, and Modrava.",
                "Zeigte authentische Böhmerwaldstädte, Täler und Handwerker rund um Kašperské Hory, Srní und Modrava.",
                "2011–2022", "Q18249524",
                "lokace televizního seriálu", "TV series filming location", "Drehort der TV-Serie",
                ["Modrava", "Kašperské Hory", "Srní", "Rejštejn", "Antýgl", "Sušice", "Kvilda", "Horská Kvilda", "Hartmanice"]),
            new("ze-sveta-lesnich-samot", "culture",
                "Ze světa lesních samot", "From the World of Forest Solitudes", "Aus der Welt der Waldeinsamkeiten",
                "Slavný šumavský román Karla Klostermanna", "Classic Šumava novel by Karel Klostermann", "Klassischer Böhmerwaldroman von K. Klostermann",
                "Kniha o osudech lidí v odlehlých šumavských lesích po ničivé vichřici v roce 1870 — dodnes živá mapa staré Šumavy.",
                "Chronicles the lives of forest dwellers after the catastrophic 1870 windstorm — still a vivid map of old Šumava.",
                "Erzählt vom Leben in den entlegenen Wäldern nach dem verheerenden Sturm von 1870.",
                "1894", "Q11834572",
                "dějiště románu", "novel setting", "Schauplatz des Romans",
                ["Srní", "Modrava", "Rokyta", "Vydra", "Antýgl", "Březník", "Kvilda", "Prášily"]),
            new("vysidleni-1945", "event",
                "Vysídlení & Železná opona (1945–1989)", "Post-War Displacement & Iron Curtain", "Vertreibung & Eiserner Vorhang (1945–1989)",
                "Zánik stovek pohraničních vesnic a vznik hraničního pásma", "Vanishing of hundreds of border villages", "Untergang hunderter Grenzdörfer",
                "Po roce 1945 bylo na Šumavě vysídleno a zbouráno přes 490 obcí a osad. Dodnes v lesích zůstávají základy domů, staré stromy a křížky.",
                "After 1945, over 490 Šumava villages and hamlets were emptied and demolished inside the Iron Curtain border zone.",
                "Nach 1945 wurden über 490 Dörfer und Weiler im Böhmerwald entsiedelt und im Grenzstreifen abgerissen.",
                "1945–1989", "Q156280",
                "zaniklá nebo vysídlená obec pohraničí", "vanished or displaced border village", "verschwundenes oder entsiedeltes Grenzdorf",
                ["Bučina", "Knížecí Pláně", "Zhůří", "Stodůlky", "Zvonková", "Prášily", "Hůrka", "Gruberg", "Přední Zvonková"],
                ["vanished-villages", "vanished_village"]),
            new("zlata-stezka", "event",
                "Zlatá stezka (11.–17. století)", "The Golden Trail (11th–17th century)", "Der Goldene Steig (11.–17. Jh.)",
                "Středověká obchodní cesta se solí z Pasova do Čech", "Medieval salt trade route from Passau to Bohemia", "Mittelalterlicher Salzhandelsweg von Passau nach Böhmen",
                "Soumaři po ní přes šumavské průsmyky dopravovali sůl, látky a koření. Díky ní rozkvetly Prachatice, Volary, Vimperk i Kašperské Hory.",
                "Pack-horse caravans carried salt across Šumava mountain passes, fueling the rise of Prachatice, Volary, Vimperk, and Kašperské Hory.",
                "Säumer brachten Salz über die Böhmerwaldpässe und ließen Prachatice, Volary, Vimperk und Kašperské Hory aufblühen.",
                "1010–1706", "Q329980",
                "zastávka nebo strážní bod Zlaté stezky", "station or stronghold on the Golden Trail", "Station oder Wehrpunkt am Goldenen Steig",
                ["Prachatice", "Volary", "Vimperk", "Kašperk", "Kašperské Hory", "České Žleby", "Strážný", "Kvilda"]),
            new("sklarstvi", "craft",
                "Éra šumavského sklářství", "Golden Era of Šumava Glassmaking", "Blütezeit der Böhmerwald-Glasmacherei",
                "Lesní sklárny proslavené po celé Evropě", "Forest glassworks famous across Europe", "Waldglashütten berühmt in ganz Europa",
                "Dostatek dřeva a čistého křemene proměnil Šumavu v centrum evropského skla — od Anína přes Lenoru po Horskou Kvildu a Antýgl.",
                "Abundant timber and pure quartz turned Šumava into a European glassmaking powerhouse from Anín and Lenora to Antýgl.",
                "Holzreichtum und reiner Quarz machten den Böhmerwald von Anín über Lenora bis Antýgl zum Zentrum europäischer Glaskunst.",
                "1600–1945", "Q1156414",
                "historická sklářská obec nebo huť", "historic glassmaking village or works", "historisches Glasmacherdorf oder Hütte",
                ["Anín", "Lenora", "Antýgl", "Horská Kvilda", "Prášily", "Vimperk", "Rejštejn", "Nová Hůrka"]),
            new("ledovcova-jezera", "nature",
                "Ledovcová jezera Šumavy", "Glacial Lakes of Šumava", "Gletscherseen des Böhmerwalds",
                "Přírodní karová jezera z doby ledové", "Glacial cirque lakes formed in the Ice Age", "Eiszeitliche Kar-Seen im Böhmerwald",
                "Unikátní soustava jezer vytesaných čtvrtohorními ledovci na obou stranách hranice — s hloubkou až 40 metrů.",
                "A rare chain of Ice Age cirque lakes carved by Quaternary glaciers on both sides of the border, up to 40 m deep.",
                "Eine einzigartige Kette eiszeitlicher Karseen beiderseits der Grenze mit Tiefen bis zu 40 Metern.",
                "Doba ledová", "Q211302",
                "ledovcové jezero Šumavy", "Šumava glacial lake", "Gletschersee im Böhmerwald",
                ["Černé jezero", "Čertovo jezero", "Plešné jezero", "Prášilské jezero", "Laka", "Velké Javorské", "Roklanské"]),
            new("sumavske-tisicovky", "nature",
                "Nejvyšší šumavské vrcholy", "Highest Peaks of Šumava", "Höchste Gipfel des Böhmerwalds",
                "Hlavní hraniční hřeben nad 1 200 m n. m.", "Main border ridge above 1,200 m", "Hauptgrenzkamm über 1.200 m",
                "Od Velkého Javoru (1 456 m) přes Roklan a Plechý až po Boubín a Poledník — páteř celé šumavské přírody.",
                "From Großer Arber (1,456 m) across Rachel and Plechý to Boubín and Poledník — the spine of the Bohemian Forest.",
                "Vom Großen Arber (1.456 m) über Rachel und Plöckenstein bis Boubín und Poledník.",
                "1 200–1 456 m", "Q8502",
                "významný šumavský vrchol", "major Šumava mountain peak", "bedeutender Böhmerwaldgipfel",
                ["Velký Javor", "Plechý", "Roklan", "Boubín", "Poledník", "Pancíř", "Špičák", "Třístoličník", "Ostrý"],
                ["peaks", "mountain_peak"]),
            new("hrady-a-zriceniny", "architecture",
                "Strážní hrady & zříceniny", "Border Castles & Ruins", "Grenzburgen & Ruinen",
                "Středověké pevnosti na ochranu obchodních cest", "Medieval strongholds guarding trade routes", "Mittelalterliche Festungen an Handelswegen",
                "Hradní síť od Kašperku a Rabí přes Velhartice až po Vítkův Hrádek a Rožmberk střežila zemskou hranici i zlaté doly.",
                "A network of castles from Kašperk and Rabí to Velhartice and Vítkův Hrádek guarded the border and gold mines.",
                "Ein Burgennetz von Kašperk und Rabí bis Velhartice und Wittinghausen schützte Grenze und Goldminen.",
                "13.–16. stol.", "Q23413",
                "strážní hrad nebo zřícenina", "border castle or ruin", "Grenzburg oder Ruine",
                ["Hrad Kašperk", "Hrad Rabí", "Hrad Velhartice", "Vítkův Hrádek", "Rožmberk", "Kunžvart", "Hus", "Dívčí Kámen"],
                ["castle", "castles", "ruins", "heritage", "monuments"]),
            new("rozhledny-sumavy", "architecture",
                "Šumavské rozhledny & vyhlídky", "Lookout Towers & Vistas", "Aussichtstürme & Panoramen",
                "Nejkrásnější výhledy od Poledníku po Boubín a Pancíř", "Panoramic views from Poledník to Boubín and Pancíř", "Panoramablicke vom Poledník bis Boubín und Pancíř",
                "Bývalé vojenské věže i historické kamenné rozhledny nabízejí za jasného počasí výhledy až na Alpy.",
                "Former watchtowers and historic stone lookouts offer Alpine views on clear days.",
                "Ehemalige Wachtürme und historische Aussichtstürme bieten bei klarem Wetter Alpenblick.",
                "1880–dnes", "Q1440300",
                "rozhledna nebo horská vyhlídka", "lookout tower or viewpoint", "Aussichtsturm oder Aussichtspunkt",
                ["Poledník", "Boubín", "Pancíř", "Javorník", "Svatobor", "Sedlo", "Churáňov", "Libín"]),
            new("poutni-mista", "architecture",
                "Poutní místa, kostely & kláštery", "Pilgrimage Sites & Monasteries", "Wallfahrtsorte & Klöster",
                "Duchovní centra staré Šumavy od Vyššího Brodu po Dobrou Vodu", "Spiritual centers from Vyšší Brod to Dobrá Voda", "Spirituelle Zentren von Vyšší Brod bis Dobrá Voda",
                "Cisterciácké kláštery, horské poutní kostely i obnovené kaple na místech zaniklých osad tvoří duchovní mapu kraje.",
                "Cistercian monasteries, mountain pilgrimage churches, and restored chapels form the spiritual map of Šumava.",
                "Zisterzienserklöster, Bergwallfahrtskirchen und wiederhergestellte Kapellen prägen das geistliche Erbe.",
                "1259–dnes", "Q44613",
                "poutní místo nebo klášter", "pilgrimage site or monastery", "Wallfahrtsort oder Kloster",
                ["Vyšší Brod", "Dobrá Voda", "Nicov", "Mouřenec", "Zlatá Koruna", "Stožec", "Svatý Tomáš", "Kájov"]),
            new("sumavska-raseliniste", "nature",
                "Slatě, rašeliniště & pralesy", "Peat Bogs & Primeval Forests", "Hochmoore & Urwälder",
                "Severská tundra uprostřed střední Evropy", "Nordic tundra in the heart of Central Europe", "Nordische Tundra mitten in Mitteleuropa",
                "Šumavské slatě a pralesy uchovávají tisíce let přírodní historie, vzácnou květenu i nejnižší teploty v Česku.",
                "Šumava's peat bogs and old-growth forests preserve millennia of natural history and rare alpine flora.",
                "Die Hochmoore und Urwälder des Böhmerwalds bewahren Jahrtausende Naturgeschichte und seltene Flora.",
                "Doba poledová", "Q1681353",
                "šumavská slať nebo prales", "peat bog or primeval forest", "Hochmoor oder Urwald",
                ["Jezerní slať", "Chalupská slať", "Tříjezerní slať", "Boubín", "Mrtvý luh", "Soumarský Most", "Modrava", "Rokyta"]),
            new("vydra-a-otava", "nature",
                "Divoká Vydra & zlatonosná Otava", "Wild Vydra & Gold-Bearing Otava", "Wilde Vydra & Goldfluss Otava",
                "Balvanité koryto Vydry a středověké rýžování zlata", "Boulder-strewn Vydra gorge & medieval gold panning", "Blockstrom der Vydra & mittelalterliches Goldwaschen",
                "Soutok Vydry a Křemelné na Čeňkově Pile dává vzniknout řece Otavě, jejíž břehy proslavilo středověké rýžování zlata.",
                "The confluence of Vydra and Křemelná forms the Otava River, famed for medieval gold panning.",
                "Der Zusammenfluss von Vydra und Křemelná bildet die Otava, berühmt für mittelalterliche Goldwäsche.",
                "Středověk – dnes", "Q938422",
                "údolí Vydry & povodí Otavy", "Vydra gorge & Otava basin", "Vydra-Tal & Otava-Gebiet",
                ["Modrava", "Antýgl", "Čeňkova Pila", "Rejštejn", "Sušice", "Hartmanice", "Rabí", "Anín"]),
            new("zelezna-ruda-zeleznice", "event",
                "Šumavská železnice & průsmyky", "Šumava Railways & Mountain Passes", "Böhmerwaldbahn & Gebirgspässe",
                "Horské tratě přes Špičácký tunel, Kubovu Huť a Nové Údolí", "Mountain railways through Špičák tunnel & Kubova Huť", "Gebirgsbahnen über Špičák-Tunnel & Kubova Huť",
                "Železnice v 19. století otevřela odlehlé šumavské lesy obchodu i turistice — včetně nejvýše položené stanice v Česku na Kubově Huti.",
                "19th-century railways opened remote Šumava forests to trade and tourism, including Czechia's highest station at Kubova Huť.",
                "Eisenbahnen des 19. Jh. erschlossen den Böhmerwald — inklusive des höchstgelegenen Bahnhofs Kubova Huť.",
                "1877–dnes", null,
                "horská železnice & průsmyk", "mountain railway & pass", "Gebirgsbahn & Pass",
                ["Železná Ruda", "Špičák", "Kubova Huť", "Nové Údolí", "Volary", "Vimperk", "Černý Kříž", "Stožec"]),
            new("horske-farmy-a-pekarny", "craft",
                "Horské farmy, sýrárny & pekárny", "Mountain Farms, Dairies & Bakeries", "Berghöfe, Käsereien & Bäckereien",
                "Regionální potraviny přímo od šumavských hospodářů", "Regional food straight from Šumava farms", "Regionale Lebensmittel direkt vom Bauernhof",
                "Rodinné statky, horské pekárny a lokální výrobci navazují na staletou tradici šumavského zemědělství a pastevectví.",
                "Family farms, mountain bakeries, and local makers continue centuries of Šumava alpine farming traditions.",
                "Familienhöfe, Bergbäckereien und regionale Betriebe führen jahrhundertealte Traditionen fort.",
                "Tradiční i současné", null,
                "lokální farma, pekárna nebo výrobce", "local farm, bakery or producer", "regionaler Hof oder Betrieb",
                ["Kvilda", "Modrava", "Srní", "Sušice", "Vimperk", "Volary", "Kašperské Hory", "Prachatice"],
                CategoryFilter: ["farm_shop", "farms", "bakery", "bakeries", "brewery", "breweries", "craft", "crafts"], MaxPlaces: 8),
            new("zanikle-obce-sumavy", "event",
                "Zaniklé obce & vysídlené osady", "Vanished Villages & Lost Hamlets", "Verschwundene Dörfer",
                "Osady, které zmizely po roce 1945 v hraničním pásmu", "Settlements lost after 1945 in the border zone", "Nach 1945 im Grenzgebiet verschwundene Siedlungen",
                "Stovky šumavských osad jako Bučina, Knížecí Pláně, Zhůří či Stodůlky dnes připomínají jen základy domů, kaple a staré aleje.",
                "Hundreds of Bohemian Forest hamlets like Bučina, Knížecí Pláně, Zhůří, and Stodůlky survive only as ruins, chapels, and tree alleys.",
                "Hunderte Siedlungen wie Buchwald, Fürstenhut und Haidl leben in Ruinen, Kapellen und alten Alleen weiter.",
                "1945–1960", "Q74047",
                "zaniklá obec nebo vysídlená osada", "vanished village or lost hamlet", "verschwundenes Dorf",
                ["Bučina", "Knížecí Pláně", "Zhůří", "Stodůlky", "Hůrka", "Zvonková", "Přední Výtoň", "Javoří Pila"],
                CategoryFilter: ["vanished_village", "vanished-villages"]),
            new("zelezna-opona", "event",
                "Železná opona & hraniční pásmo", "Iron Curtain & Border Zone", "Eiserner Vorhang & Grenzgebiet",
                "Čtyři desetiletí uzavřené hranice uprostřed Evropy", "Four decades of a sealed border across Europe", "Vier Jahrzehnte geschlossene Grenze mitten in Europa",
                "Od roku 1948 do 1989 dělily Šumavu dráty, signální stěny a strážní věže — dnes po nich vedou pamětní stezky na Bučině, Poledníku a Železné Rudě.",
                "From 1948 to 1989 barbed wire and watchtowers divided Šumava — today memorial trails trace the former border.",
                "Von 1948 bis 1989 teilten Grenzzäune und Wachtürme den Böhmerwald — heute erinnern Gedenkpfade daran.",
                "1948–1989", "Q124425",
                "místo bývalé železné opony", "former Iron Curtain site", "Ort am ehemaligen Eisernen Vorhang",
                ["Bučina", "Poledník", "Železná Ruda", "Strážný", "Nové Údolí", "České Žleby", "Zadní Zvonková", "Kvilda"]),
            new("vorarstvi-a-kanaly", "craft",
                "Vorařství & plavební kanály", "Timber Rafting & Navigation Canals", "Holztrift & Schwemmkanäle",
                "Technické zázraky 18. století pro plavení dřeva", "18th-century engineering marvels for floating timber", "Ingenieurskunst des 18. Jahrhunderts für die Holztrift",
                "Schwarzenberský a Vchynicko-tetovský plavební kanál umožnily dopravit miliony kubíků šumavského dřeva až do Prahy a Vídně.",
                "The Schwarzenberg and Vchynice-Tetov canals carried millions of cubic meters of Šumava timber to Prague and Vienna.",
                "Der Schwarzenbergsche und der Chinitz-Tettauer Schwemmkanal brachten Holz bis nach Prag und Wien.",
                "1789–1962", "Q1749798",
                "památka vorařství a plavení dřeva", "timber-floating canal landmark", "Denkmal der Holztrift",
                ["Schwarzenberský plavební kanál", "Vchynicko-tetovský", "Jelení Vrchy", "Srní", "Modrava", "Čeňkova Pila", "Nová Pec", "Vyšší Brod"]),
            new("kralovska-mesta-sumavy", "architecture",
                "Šumavská města & historická centra", "Historic Šumava Towns", "Historische Städte im Böhmerwald",
                "Renesanční náměstí, zlatokopecká města a podhorské brány", "Renaissance squares, gold-mining towns, and foothills gateways", "Renaissanceplätze, Goldstädte und Tore zum Böhmerwald",
                "Prachatice, Sušice, Kašperské Hory, Vimperk, Volary i Český Krumlov tvoří historický věnec měst na prahu Šumavy.",
                "Prachatice, Sušice, Kašperské Hory, Vimperk, Volary, and Český Krumlov form the historic ring of Šumava towns.",
                "Prachatice, Sušice, Bergreichenstein, Winterberg, Wallern und Krumau bilden den historischen Städtekranz.",
                "13.–21. stol.", "Q515",
                "historické šumavské město", "historic Šumava town", "historische Böhmerwaldstadt",
                ["Prachatice", "Sušice", "Kašperské Hory", "Vimperk", "Volary", "Český Krumlov", "Horní Planá", "Klatovy"]),
            new("prameny-a-vodopady", "nature",
                "Horské prameny, říčky & vodopády", "Mountain Springs & Waterfalls", "Bergquellen & Wasserfälle",
                "Pramen Vltavy, Bílá strž a čisté horské bystřiny", "Source of the Vltava, Bílá strž waterfall, and mountain streams", "Moldauquelle, Bílá strž und klare Bergbäche",
                "Šumava je střechou Evropy — pramení tu Vltava, Křemelná, Vydra i Blanice a z ledovcových karů padá vodopád Bílá strž.",
                "Šumava is the roof of Central Europe — home to the source of the Vltava, Bílá strž waterfall, and crystal streams.",
                "Im Böhmerwald entspringen Moldau, Vydra und Křemelná, und der Wasserfall Bílá strž stürzt ins Tal.",
                "Přírodní dědictví", "Q34038",
                "pramen nebo vodopád Šumavy", "Šumava spring or waterfall", "Quelle oder Wasserfall",
                ["Pramen Vltavy", "Bílá strž", "Čeňkova Pila", "Antýgl", "Modrava", "Kvilda", "Černé jezero", "Čertovo jezero"]),
            new("kelti-a-hradiste", "event",
                "Kelti, zlato & pravěká hradiště", "Celts, Gold & Ancient Hillforts", "Kelten, Gold & Urzeitliche Burgwälle",
                "Nejvyšší keltské oppidum v Čechách na Obřím hradě", "Bohemia's highest Celtic hillfort at Obří hrad", "Böhmens höchstes keltisches Oppidum am Riesenburg",
                "Dávno před příchodem středověkých kolonistů rýžovali na Otavě zlato Keltové a nad Popelnou vybudovali tajemný Obří hrad.",
                "Long before medieval settlers, Celts panned gold along the Otava and built the mysterious Obří hrad hillfort.",
                "Lange vor dem Mittelalter wuschen Kelten Gold an der Otava und errichteten die mystische Riesenburg.",
                "5.–1. stol. př. n. l.", "Q35966",
                "keltská nebo pravěká lokalita", "Celtic or prehistoric site", "keltische oder urzeitliche Stätte",
                ["Obří hrad", "Sedlo", "Kašperské Hory", "Sušice", "Rejštejn", "Hartmanice", "Annín", "Rabí"]),
            new("horske-chaty-a-rozcesti", "architecture",
                "Legendární horské chaty & rozcestí", "Iconic Mountain Chalets & Passes", "Legendäre Berghütten & Pässe",
                "Klub českých turistů a tradiční horské boudy", "Czech Tourist Club refuges and historic mountain lodges", "Schutzhütten des Tschechischen Touristenklubs",
                "Klostermannova chata na Modravě, Turnerova chata u Vydry či chaty na Pancíři, Špičáku a Horské Kvildě vítají turisty už přes sto let.",
                "Klostermann Chalet at Modrava, Turner Chalet by the Vydra, and lodges on Pancíř and Horská Kvilda have welcomed hikers for over a century.",
                "Die Klostermannhütte, Turnerhütte und Berghütten am Panzer und Außergefild empfangen Wanderer seit über 100 Jahren.",
                "1888–dnes", "Q182676",
                "horská chata nebo turistické rozcestí", "mountain chalet or trailhead", "Berghütte oder Wanderknotenpunkt",
                ["Klostermannova chata", "Turnerova chata", "Modrava", "Horská Kvilda", "Kvilda", "Pancíř", "Špičák", "Churáňov"]),
            new("bavorsky-les-preshranicni", "nature",
                "Bavorský les & přeshraniční Šumava", "Bavarian Forest & Cross-Border Peaks", "Bayerischer Wald & Grenzregion",
                "Zelená střecha Evropy bez hranic", "The Green Roof of Europe across Czechia and Bavaria", "Das Grüne Dach Europas ohne Grenzen",
                "Národní park Šumava a Nationalpark Bayerischer Wald tvoří největší souvislý lesní komplex střední Evropy kolem Velkého Javoru, Roklanu a Luzného.",
                "Šumava and Bavarian Forest National Parks form Central Europe's largest contiguous forest around Großer Arber, Rachel, and Lusen.",
                "Nationalpark Šumava und Bayerischer Wald bilden das größte zusammenhängende Waldgebiet Mitteleuropas.",
                "1970–dnes", "Q46169",
                "přeshraniční vrchol nebo hraniční bod", "cross-border peak or landmark", "grenzüberschreitender Gipfel",
                ["Velký Javor", "Roklan", "Luzný", "Třístoličník", "Plechý", "Železná Ruda", "Strážný", "Bučina"])
        };

        var candidatePlaces = await db.Places.AsNoTracking()
            .Where(p => p.NameCs.Length <= 80)
            .Select(p => new
            {
                p.SlugCs,
                p.SlugEn,
                p.NameCs,
                p.NameEn,
                p.NameDe,
                p.Category,
                p.Municipality,
                p.ElevationM,
                p.YearFounded,
                p.YearDissolved,
                p.ImageUrl
            })
            .ToListAsync(ct);

        var placeToHubIds = new Dictionary<string, HashSet<string>>(StringComparer.OrdinalIgnoreCase);
        var matchedPerHub = new Dictionary<string, List<(string SlugCs, string SlugEn, string NameCs, string NameEn, string? NameDe, string Category, string? Municipality, int? ElevationM, int? YearFounded, int? YearDissolved, string ImageUrl)>>();

        foreach (var bp in blueprints)
        {
            var matched = new List<(string SlugCs, string SlugEn, string NameCs, string NameEn, string? NameDe, string Category, string? Municipality, int? ElevationM, int? YearFounded, int? YearDissolved, string ImageUrl)>();
            var usedSlugs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            foreach (var kw in bp.NameKeywords)
            {
                if (matched.Count >= bp.MaxPlaces)
                {
                    break;
                }

                var hit = candidatePlaces
                    .Where(p => !usedSlugs.Contains(p.SlugCs))
                    .Where(p => bp.CategoryFilter == null || bp.CategoryFilter.Contains(p.Category))
                    .Where(p =>
                        MatchesWholeWord(p.NameCs, kw) ||
                        MatchesWholeWord(p.NameEn, kw) ||
                        MatchesWholeWord(p.NameDe, kw) ||
                        (bp.CategoryFilter != null && MatchesWholeWord(p.Municipality, kw)))
                    .OrderByDescending(p => string.Equals(p.NameCs, kw, StringComparison.OrdinalIgnoreCase) ? 10 : 0)
                    .ThenByDescending(p => !string.IsNullOrWhiteSpace(p.ImageUrl) ? 3 : 0)
                    .ThenByDescending(p => p.ElevationM.HasValue ? 1 : 0)
                    .ThenBy(p => p.NameCs.Length)
                    .FirstOrDefault();

                if (hit is not null)
                {
                    usedSlugs.Add(hit.SlugCs);
                    matched.Add((hit.SlugCs, hit.SlugEn, hit.NameCs, hit.NameEn, hit.NameDe, hit.Category, hit.Municipality, hit.ElevationM, hit.YearFounded, hit.YearDissolved, hit.ImageUrl));
                    if (!placeToHubIds.TryGetValue(hit.SlugCs, out var set))
                    {
                        set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                        placeToHubIds[hit.SlugCs] = set;
                    }
                    set.Add(bp.Id);
                }
            }

            matchedPerHub[bp.Id] = matched;
        }

        var hubs = new List<SemanticGraphHubDto>();
        var totalConnections = 0;

        foreach (var bp in blueprints)
        {
            var places = matchedPerHub[bp.Id].Select(p =>
            {
                var shared = placeToHubIds.TryGetValue(p.SlugCs, out var set)
                    ? set.Where(id => !string.Equals(id, bp.Id, StringComparison.OrdinalIgnoreCase)).ToList()
                    : new List<string>();
                return new SemanticGraphPlaceDto(
                    p.SlugCs, p.SlugEn, p.NameCs, p.NameEn, p.NameDe,
                    p.Category, p.Municipality, p.ElevationM, p.YearFounded, p.YearDissolved, p.ImageUrl,
                    bp.RelationCs, bp.RelationEn, bp.RelationDe, shared);
            }).ToList();

            totalConnections += places.Count;
            hubs.Add(new SemanticGraphHubDto(
                bp.Id, bp.Type,
                bp.TitleCs, bp.TitleEn, bp.TitleDe,
                bp.SubtitleCs, bp.SubtitleEn, bp.SubtitleDe,
                bp.DescriptionCs, bp.DescriptionEn, bp.DescriptionDe,
                bp.Period, bp.WikidataQid, places));
        }

        return new SemanticGraphResponse(hubs.Count, totalConnections, hubs);
    }

    private static async Task<EntityEgoGraphResponse?> BuildEntityEgoGraphAsync(
        string normalizedSlug,
        AppDbContext db,
        IAppCache cache,
        CancellationToken ct)
    {
        var center = await db.Places.AsNoTracking()
            .FirstOrDefaultAsync(
                p => p.SlugCs.ToLower() == normalizedSlug ||
                     p.SlugEn.ToLower() == normalizedSlug ||
                     (p.WikidataQid != null && p.WikidataQid.ToLower() == normalizedSlug),
                ct);

        if (center is null)
        {
            return null;
        }

        var fullGraph = await cache.GetOrCreateAsync(
            "semantic:graph:v4",
            async token => await BuildKnowledgeGraphAsync(db, token),
            TimeSpan.FromHours(24),
            ct);

        var layer1 = new List<EntityGraphNodeDto>();
        var layer2 = new List<EntityGraphNodeDto>();
        var usedIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { $"place:{center.SlugCs}" };

        // 1. Curated hubs connected directly to this entity
        var matchingHubs = fullGraph.Hubs
            .Where(h => h.Places.Any(pl => string.Equals(pl.SlugCs, center.SlugCs, StringComparison.OrdinalIgnoreCase)))
            .Take(3)
            .ToList();

        foreach (var hub in matchingHubs)
        {
            var hubNodeId = $"hub:{hub.Id}";
            if (!usedIds.Add(hubNodeId))
            {
                continue;
            }
            var matchPlace = hub.Places.First(pl => string.Equals(pl.SlugCs, center.SlugCs, StringComparison.OrdinalIgnoreCase));
            layer1.Add(new EntityGraphNodeDto(
                hubNodeId, "hub", null, null, hub.Id,
                hub.TitleCs, hub.TitleEn, hub.TitleDe,
                hub.Type, null, null, string.Empty,
                matchPlace.RelationCs, matchPlace.RelationEn, matchPlace.RelationDe,
                null));

            // Layer 2: peer places in this hub
            foreach (var peer in hub.Places
                .Where(pl => !string.Equals(pl.SlugCs, center.SlugCs, StringComparison.OrdinalIgnoreCase))
                .Take(2))
            {
                var peerId = $"place:{peer.SlugCs}";
                if (layer2.Count >= 10 || !usedIds.Add(peerId))
                {
                    continue;
                }
                layer2.Add(new EntityGraphNodeDto(
                    peerId, "place", peer.SlugCs, peer.SlugEn, null,
                    peer.NameCs, peer.NameEn, peer.NameDe,
                    peer.Category, peer.Municipality, peer.ElevationM, peer.ImageUrl,
                    peer.RelationCs, peer.RelationEn, peer.RelationDe,
                    hubNodeId));
            }
        }

        // 2. Nearby & same-municipality / same-category places from PostgreSQL (fast bounding box)
        var latDelta = 0.16; // ~18 km
        var lngDelta = 0.24;
        var nearby = await db.Places.AsNoTracking()
            .Where(p => p.Id != center.Id &&
                        p.Latitude >= center.Latitude - latDelta &&
                        p.Latitude <= center.Latitude + latDelta &&
                        p.Longitude >= center.Longitude - lngDelta &&
                        p.Longitude <= center.Longitude + lngDelta)
            .Select(p => new
            {
                p.SlugCs,
                p.SlugEn,
                p.NameCs,
                p.NameEn,
                p.NameDe,
                p.Category,
                p.Municipality,
                p.ElevationM,
                p.ImageUrl,
                p.Latitude,
                p.Longitude
            })
            .Take(400)
            .ToListAsync(ct);

        var ranked = nearby
            .Select(p => new
            {
                Place = p,
                DistKm = GeoMath.DistanceKm(center.Latitude, center.Longitude, p.Latitude, p.Longitude),
                SameMuni = !string.IsNullOrWhiteSpace(center.Municipality) &&
                           string.Equals(p.Municipality, center.Municipality, StringComparison.OrdinalIgnoreCase),
                SameCat = string.Equals(p.Category, center.Category, StringComparison.OrdinalIgnoreCase)
            })
            .OrderByDescending(x => x.SameMuni ? 4 : 0)
            .ThenByDescending(x => x.SameCat ? 2 : 0)
            .ThenByDescending(x => !string.IsNullOrWhiteSpace(x.Place.ImageUrl) ? 2 : 0)
            .ThenBy(x => x.DistKm)
            .ToList();

        foreach (var item in ranked)
        {
            if (layer1.Count >= 9)
            {
                break;
            }

            var nodeId = $"place:{item.Place.SlugCs}";
            if (!usedIds.Add(nodeId))
            {
                continue;
            }

            var distStr = item.DistKm.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture);
            var (relCs, relEn, relDe) = item.SameMuni
                ? ($"stejná obec · {distStr} km", $"same municipality · {distStr} km", $"gleiche Gemeinde · {distStr} km")
                : item.SameCat
                    ? ($"stejný typ · {distStr} km", $"same type · {distStr} km", $"gleicher Typ · {distStr} km")
                    : ($"v okolí · {distStr} km", $"nearby · {distStr} km", $"in der Nähe · {distStr} km");

            layer1.Add(new EntityGraphNodeDto(
                nodeId, "place", item.Place.SlugCs, item.Place.SlugEn, null,
                item.Place.NameCs, item.Place.NameEn, item.Place.NameDe,
                item.Place.Category, item.Place.Municipality, item.Place.ElevationM, item.Place.ImageUrl,
                relCs, relEn, relDe,
                null));

            // Layer 2: connect hubs belonging to this neighbor OR next-nearest places
            var neighborHub = fullGraph.Hubs.FirstOrDefault(h =>
                !usedIds.Contains($"hub:{h.Id}") &&
                h.Places.Any(pl => string.Equals(pl.SlugCs, item.Place.SlugCs, StringComparison.OrdinalIgnoreCase)));
            if (neighborHub is not null && layer2.Count < 10)
            {
                var nHubId = $"hub:{neighborHub.Id}";
                if (usedIds.Add(nHubId))
                {
                    layer2.Add(new EntityGraphNodeDto(
                        nHubId, "hub", null, null, neighborHub.Id,
                        neighborHub.TitleCs, neighborHub.TitleEn, neighborHub.TitleDe,
                        neighborHub.Type, null, null, string.Empty,
                        $"téma přes {item.Place.NameCs}", $"topic via {item.Place.NameEn}", $"Thema über {item.Place.NameDe ?? item.Place.NameEn}",
                        nodeId));
                }
            }
        }

        // Fill remaining Layer 2 slots with secondary related places connected to their closest Layer 1 place node
        var layer1PlaceCoords = layer1
            .Where(n => n.Kind == "place")
            .Select(n => new
            {
                Node = n,
                Match = ranked.FirstOrDefault(r => $"place:{r.Place.SlugCs}" == n.Id)
            })
            .Where(x => x.Match is not null)
            .ToList();
        foreach (var item in ranked.Skip(10))
        {
            if (layer2.Count >= 8 || layer1PlaceCoords.Count == 0)
            {
                break;
            }

            var nodeId = $"place:{item.Place.SlugCs}";
            if (!usedIds.Add(nodeId))
            {
                continue;
            }
            var closestParent = layer1PlaceCoords
                .Select(p => new
                {
                    p.Node,
                    DistKm = GeoMath.DistanceKm(p.Match!.Place.Latitude, p.Match.Place.Longitude, item.Place.Latitude, item.Place.Longitude)
                })
                .OrderBy(x => x.DistKm)
                .First();
            var distStr = closestParent.DistKm.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture);
            layer2.Add(new EntityGraphNodeDto(
                nodeId, "place", item.Place.SlugCs, item.Place.SlugEn, null,
                item.Place.NameCs, item.Place.NameEn, item.Place.NameDe,
                item.Place.Category, item.Place.Municipality, item.Place.ElevationM, item.Place.ImageUrl,
                $"poblíž · {distStr} km", $"nearby · {distStr} km", $"in der Nähe · {distStr} km",
                closestParent.Node.Id));
        }

        var centerDto = new EntityGraphCenterDto(
            center.SlugCs, center.SlugEn, center.NameCs, center.NameEn, center.NameDe,
            center.Category, center.Municipality, center.ElevationM,
            center.YearFounded, center.YearDissolved, center.ImageUrl,
            center.SummaryCs, center.SummaryEn);

        return new EntityEgoGraphResponse(centerDto, layer1, layer2);
    }

    private static bool MatchesWholeWord(string? text, string keyword)
    {
        if (string.IsNullOrWhiteSpace(text) || string.IsNullOrWhiteSpace(keyword))
        {
            return false;
        }

        var idx = text.IndexOf(keyword, StringComparison.OrdinalIgnoreCase);
        while (idx >= 0)
        {
            var startOk = idx == 0 || !char.IsLetterOrDigit(text[idx - 1]);
            var endIdx = idx + keyword.Length;
            var endOk = endIdx == text.Length || !char.IsLetterOrDigit(text[endIdx]);
            if (startOk && endOk)
            {
                return true;
            }

            idx = text.IndexOf(keyword, idx + 1, StringComparison.OrdinalIgnoreCase);
        }
        return false;
    }

    private static async Task<SemanticCollectionsResponse> BuildCollectionsAsync(
        AppDbContext db,
        CancellationToken ct)
    {
        var totalPlaces = await db.Places.AsNoTracking().CountAsync(ct);
        var wikidataCount = await db.Places.AsNoTracking().CountAsync(p => p.WikidataQid != null && p.WikidataQid != "", ct);
        var osmCount = await db.Places.AsNoTracking().CountAsync(p => p.Kind == PlaceKind.Farm || p.Kind == PlaceKind.Craft, ct);

        // Collection 1: Vanished villages with historical German names (wdt:P576 / nameDe)
        var vanishedQuery = db.Places.AsNoTracking()
            .Where(p =>
                (p.Category == "vanished-villages" || p.Category == "vanished_village") &&
                !p.NameCs.Contains("Klášter") &&
                !p.NameEn.Contains("Abbey"));
        var vanishedTotal = await vanishedQuery.CountAsync(ct);
        var vanishedTop = await vanishedQuery
            .OrderByDescending(p => p.ImageUrl != "")
            .ThenByDescending(p => p.NameDe != null && p.NameDe != "")
            .ThenBy(p => p.NameCs)
            .Take(8)
            .ToListAsync(ct);

        // Collection 2: Highest Šumava peaks (wdt:P2044 elevation 1150m–1500m, peak category only)
        var peaksQuery = db.Places.AsNoTracking()
            .Where(p =>
                (p.Category == "peaks" || p.Category == "mountain_peak") &&
                p.ElevationM != null &&
                p.ElevationM >= 1150 &&
                p.ElevationM <= 1500);
        var peaksTotal = await peaksQuery.CountAsync(ct);
        var peaksTop = await peaksQuery
            .OrderByDescending(p => p.ElevationM)
            .Take(8)
            .ToListAsync(ct);

        // Collection 3: NPÚ Registered Monuments (wdt:P762)
        var npuQuery = db.Places.AsNoTracking()
            .Where(p => p.NpuId != null && p.NpuId != "");
        var npuTotal = await npuQuery.CountAsync(ct);
        var npuTop = await npuQuery
            .OrderByDescending(p => p.ImageUrl != "")
            .ThenBy(p => p.NameCs)
            .Take(8)
            .ToListAsync(ct);

        // Collection 4: Local producers with regional products (OSM + Schema.org)
        var prodQuery = db.Places.AsNoTracking()
            .Where(p => (p.Kind == PlaceKind.Farm || p.Kind == PlaceKind.Craft) && p.ProductsCs.Length > 0);
        var prodTotal = await prodQuery.CountAsync(ct);
        var prodTop = await prodQuery
            .OrderByDescending(p => p.ImageUrl != "")
            .ThenByDescending(p => p.WebsiteUrl != null && p.WebsiteUrl != "")
            .ThenBy(p => p.NameCs)
            .Take(8)
            .ToListAsync(ct);

        var collections = new List<SemanticCollectionDto>
        {
            new(
                "vanished-bilingual",
                "wdt:P31 = Q350895 (Zaniklé sídlo) · wdt:P1448",
                "Zaniklé obce s historickým německým názvem",
                "Vanished Villages with Historical German Names",
                "Verschwundene Dörfer mit historischem Namen",
                "Šumavské osady vysídlené po roce 1945 propojené s historickými názvy a leteckými snímky.",
                "Borderland settlements displaced after 1945 linked with historical names and 1950s aerial imagery.",
                "Nach 1945 verschwundene Siedlungen des Böhmerwalds mit historischen Namen und Luftbildern.",
                vanishedTotal,
                vanishedTop.Select(p => new SemanticCollectionItemDto(
                    p.SlugCs, p.SlugEn, p.NameCs, p.NameEn, p.NameDe, p.Category, p.WikidataQid,
                    !string.IsNullOrWhiteSpace(p.NameDe) ? $"Historicky: {p.NameDe}" : p.Municipality,
                    !string.IsNullOrWhiteSpace(p.NameDe) ? $"Historical: {p.NameDe}" : p.Municipality,
                    !string.IsNullOrWhiteSpace(p.NameDe) ? $"Historisch: {p.NameDe}" : p.Municipality,
                    p.ImageUrl)).ToList()),
            new(
                "highest-peaks",
                "wdt:P2044 (nadmořská výška ≥ 1 150 m)",
                "Nejvyšší vrcholy Šumavy",
                "Highest Peaks of Šumava",
                "Höchste Gipfel des Böhmerwalds",
                "Horské vrcholy vyfiltrované přímo přes Wikidata vlastnost nadmořské výšky P2044.",
                "Mountain summits queried directly through Wikidata elevation property P2044.",
                "Berggipfel direkt gefiltert über die Wikidata-Höheneigenschaft P2044.",
                peaksTotal,
                peaksTop.Select(p => new SemanticCollectionItemDto(
                    p.SlugCs, p.SlugEn, p.NameCs, p.NameEn, p.NameDe, p.Category, p.WikidataQid,
                    p.ElevationM.HasValue ? $"{p.ElevationM.Value} m n. m." : null,
                    p.ElevationM.HasValue ? $"{p.ElevationM.Value} m" : null,
                    p.ElevationM.HasValue ? $"{p.ElevationM.Value} m ü. M." : null,
                    p.ImageUrl)).ToList()),
            new(
                "npu-monuments",
                "wdt:P762 (Památkový katalog NPÚ)",
                "Kulturní památky v registru NPÚ",
                "NPÚ Registered Heritage Monuments",
                "Kulturdenkmäler im NPÚ-Register",
                "Objekty s oficiálním identifikačním číslem ÚSKP z Národního památkového ústavu.",
                "Landmarks carrying an official ÚSKP identifier from the Czech National Heritage Institute.",
                "Denkmäler mit offizieller ÚSKP-Nummer des Tschechischen Denkmalschutzinstituts.",
                npuTotal,
                npuTop.Select(p => new SemanticCollectionItemDto(
                    p.SlugCs, p.SlugEn, p.NameCs, p.NameEn, p.NameDe, p.Category, p.WikidataQid,
                    p.NpuId is not null ? $"NPÚ: {p.NpuId}" : null,
                    p.NpuId is not null ? $"NPÚ: {p.NpuId}" : null,
                    p.NpuId is not null ? $"NPÚ: {p.NpuId}" : null,
                    p.ImageUrl)).ToList()),
            new(
                "local-producers",
                "schema:LocalBusiness · schema:makesOffer",
                "Regionální farmy & řemesla s nabídkou",
                "Local Farms & Crafts with Offerings",
                "Regionale Höfe & Handwerk mit Angebot",
                "Šumavští výrobci obohacení o veřejná data OpenStreetMap a Schema.org JSON-LD.",
                "Šumava producers enriched via OpenStreetMap and public Schema.org JSON-LD metadata.",
                "Regionale Betriebe angereichert mit OpenStreetMap- und Schema.org-JSON-LD-Daten.",
                prodTotal,
                prodTop.Select(p => new SemanticCollectionItemDto(
                    p.SlugCs, p.SlugEn, p.NameCs, p.NameEn, p.NameDe, p.Category, p.WikidataQid,
                    string.Join(", ", p.ProductsCs.Take(2)),
                    string.Join(", ", p.ProductsEn.Take(2)),
                    string.Join(", ", p.ProductsEn.Take(2)),
                    p.ImageUrl)).ToList()),
        };

        // Each entity carries ~11 RDF triples (type, labels cs/en/de, lat, lon, category, municipality, elevation, sameAs, source)
        return new SemanticCollectionsResponse(
            totalPlaces * 11,
            wikidataCount,
            osmCount,
            collections);
    }

    private static async Task<SemanticPathResponse> FindSemanticPathAsync(
        AppDbContext db,
        string fromKey,
        string toKey,
        CancellationToken ct)
    {
        var start = await db.Places.AsNoTracking()
            .FirstOrDefaultAsync(p => p.SlugCs == fromKey || p.SlugEn == fromKey || p.NameCs.ToLower() == fromKey, ct);
        var target = await db.Places.AsNoTracking()
            .FirstOrDefaultAsync(p => p.SlugCs == toKey || p.SlugEn == toKey || p.NameCs.ToLower() == toKey, ct);

        if (start is null || target is null)
        {
            return new SemanticPathResponse(false, 0, [], []);
        }

        if (start.Id == target.Id)
        {
            return new SemanticPathResponse(true, 0, [ToNode(start)], []);
        }

        // Direct 1-hop semantic relation check
        var directEdge = TryDescribeDirectRelation(start, target);
        if (directEdge is not null)
        {
            return new SemanticPathResponse(true, 1, [ToNode(start), ToNode(target)], [directEdge]);
        }

        // 2-hop semantic bridge: find an entity that connects start and target via municipality, category, or proximity
        var midCandidates = await db.Places.AsNoTracking()
            .Where(p =>
                p.Id != start.Id &&
                p.Id != target.Id &&
                (
                    (start.Municipality != null && p.Municipality == start.Municipality) ||
                    (target.Municipality != null && p.Municipality == target.Municipality) ||
                    p.Category == start.Category ||
                    p.Category == target.Category))
            .OrderByDescending(p => p.ImageUrl != "")
            .ThenByDescending(p => p.WikidataQid != null && p.WikidataQid != "")
            .Take(250)
            .ToListAsync(ct);

        foreach (var bridge in midCandidates)
        {
            var e1 = TryDescribeDirectRelation(start, bridge);
            if (e1 is null)
            {
                continue;
            }

            var e2 = TryDescribeDirectRelation(bridge, target);
            if (e2 is null)
            {
                continue;
            }

            return new SemanticPathResponse(
                true,
                2,
                [ToNode(start), ToNode(bridge), ToNode(target)],
                [e1, e2]);
        }

        // 3-hop geographic + semantic bridge through a well-known hub near midpoint
        var midLat = (start.Latitude + target.Latitude) / 2.0;
        var midLon = (start.Longitude + target.Longitude) / 2.0;
        var hub = await db.Places.AsNoTracking()
            .Where(p =>
                p.Id != start.Id &&
                p.Id != target.Id &&
                p.ImageUrl != "" &&
                p.Latitude >= midLat - 0.15 &&
                p.Latitude <= midLat + 0.15 &&
                p.Longitude >= midLon - 0.2 &&
                p.Longitude <= midLon + 0.2)
            .OrderByDescending(p => p.HistoryCs != "")
            .FirstOrDefaultAsync(ct);

        if (hub is not null)
        {
            var d1 = Math.Round(GeoMath.DistanceKm(start.Latitude, start.Longitude, hub.Latitude, hub.Longitude), 1);
            var d2 = Math.Round(GeoMath.DistanceKm(hub.Latitude, hub.Longitude, target.Latitude, target.Longitude), 1);
            return new SemanticPathResponse(
                true,
                2,
                [ToNode(start), ToNode(hub), ToNode(target)],
                [
                    new SemanticEdgeDto(
                        "geo:corridor",
                        $"geografická spojnice v regionu Šumava ({d1} km)",
                        $"Šumava regional corridor ({d1} km)",
                        $"regionale Verbindung im Böhmerwald ({d1} km)"),
                    new SemanticEdgeDto(
                        "geo:corridor",
                        $"pokračuje směrem k cíli ({d2} km)",
                        $"continues toward target ({d2} km)",
                        $"führt weiter zum Ziel ({d2} km)"),
                ]);
        }

        var dist = Math.Round(GeoMath.DistanceKm(start.Latitude, start.Longitude, target.Latitude, target.Longitude), 1);
        return new SemanticPathResponse(
            true,
            1,
            [ToNode(start), ToNode(target)],
            [
                new SemanticEdgeDto(
                    "wdt:P706",
                    $"obě entity patří do geografického celku Šumava ({dist} km)",
                    $"both entities belong to the Šumava region ({dist} km)",
                    $"beide Orte gehören zur Region Böhmerwald ({dist} km)"),
            ]);
    }

    private static SemanticEdgeDto? TryDescribeDirectRelation(Place a, Place b)
    {
        if (!string.IsNullOrWhiteSpace(a.Municipality) &&
            string.Equals(a.Municipality, b.Municipality, StringComparison.OrdinalIgnoreCase))
        {
            return new SemanticEdgeDto(
                "wdt:P131",
                $"sdílí obec / správní celek ({a.Municipality})",
                $"shares municipality ({a.Municipality})",
                $"teilt dieselbe Gemeinde ({a.Municipality})");
        }

        var distKm = Math.Round(GeoMath.DistanceKm(a.Latitude, a.Longitude, b.Latitude, b.Longitude), 1);
        if (distKm <= 6.5)
        {
            return new SemanticEdgeDto(
                "geo:near",
                $"přímé geografické sousedství ({distKm} km)",
                $"direct geographic neighbor ({distKm} km)",
                $"direkte geografische Nachbarschaft ({distKm} km)");
        }

        if (!string.IsNullOrWhiteSpace(a.Category) &&
            string.Equals(a.Category, b.Category, StringComparison.OrdinalIgnoreCase))
        {
            return new SemanticEdgeDto(
                "wdt:P31",
                $"sdílí sémantickou třídu ({a.Category})",
                $"shares semantic class ({a.Category})",
                $"teilt dieselbe semantische Klasse ({a.Category})");
        }

        if (a.YearFounded.HasValue && b.YearFounded.HasValue &&
            Math.Abs(a.YearFounded.Value - b.YearFounded.Value) <= 60)
        {
            return new SemanticEdgeDto(
                "wdt:P571",
                $"vznikly ve stejné historické epoše ({a.YearFounded} / {b.YearFounded})",
                $"founded in the same historical era ({a.YearFounded} / {b.YearFounded})",
                $"in derselben historischen Epoche gegründet ({a.YearFounded} / {b.YearFounded})");
        }

        return null;
    }

    private static SemanticNodeDto ToNode(Place p) =>
        new(
            p.Id.ToString(),
            p.SlugCs,
            p.SlugEn,
            p.NameCs,
            p.NameEn,
            p.NameDe,
            p.Category,
            p.WikidataQid,
            p.Municipality,
            p.ElevationM,
            p.ImageUrl);
}
