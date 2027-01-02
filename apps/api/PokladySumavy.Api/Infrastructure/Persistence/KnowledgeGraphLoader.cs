using System.Globalization;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Domain;

namespace PokladySumavy.Api.Infrastructure.Persistence;

public static partial class KnowledgeGraphLoader
{
    private const int _batchSize = 2000;

    private static readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    private static readonly Dictionary<string, (string Cs, string En)> _osmSubcategoryLabels =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["butcher"] = ("řeznictví", "butcher"),
            ["bakery"] = ("pekárna", "bakery"),
            ["farm"] = ("farma a prodej ze dvora", "local farm"),
            ["brewery"] = ("minipivovar", "microbrewery"),
            ["cheese"] = ("sýrárna", "cheese shop"),
            ["dairy"] = ("mlékárna", "dairy"),
            ["greengrocer"] = ("ovoce a zelenina", "greengrocer"),
            ["beverages"] = ("regionální nápoje", "beverages"),
            ["honey"] = ("včelařství a med", "beekeeping & honey"),
            ["craft"] = ("řemeslná dílna", "craft workshop"),
            ["pottery"] = ("keramická dílna", "pottery"),
            ["glass"] = ("sklářství", "glassmaking"),
            ["carpenter"] = ("truhlářství", "carpentry"),
            ["blacksmith"] = ("kovářství", "blacksmith"),
            ["deli"] = ("lahůdky", "delicatessen"),
            ["confectionery"] = ("cukrárna", "confectionery"),
            ["pastry"] = ("cukrárna a pečivo", "pastry shop"),
            ["organic"] = ("biopotraviny", "organic shop"),
            ["wine"] = ("vinotéka", "wine shop"),
            ["coffee"] = ("pražírna kávy", "coffee roastery"),
            ["tea"] = ("čajovna", "tea shop"),
            ["seafood"] = ("rybárna", "fish shop"),
            ["chocolate"] = ("čokoládovna", "chocolate shop"),
            ["marketplace"] = ("farmářský trh", "farmers market"),
        };

    public static (string Cs, string En) LocalizeOsmSubcategory(string? raw, string fallbackCategory)
    {
        var key = (raw ?? fallbackCategory).Trim();
        if (_osmSubcategoryLabels.TryGetValue(key, out var mapped))
        {
            return mapped;
        }

        return (key, key);
    }

    public static async Task SeedAllAsync(AppDbContext db, string contentRootPath, CancellationToken ct = default)
    {
        await EnsureSemanticColumnsExistAsync(db, ct);

        var existingKeys = await db.Places
            .AsNoTracking()
            .Select(p => new { p.SlugCs, p.SlugEn, p.WikidataQid, p.OsmId })
            .ToListAsync(ct);

        var existingSlugs = new HashSet<string>(
            existingKeys.SelectMany(p => new[] { p.SlugCs, p.SlugEn }),
            StringComparer.OrdinalIgnoreCase);
        var existingQids = new HashSet<string>(
            existingKeys.Where(p => !string.IsNullOrWhiteSpace(p.WikidataQid)).Select(p => p.WikidataQid!),
            StringComparer.OrdinalIgnoreCase);
        var existingOsmIds = new HashSet<string>(
            existingKeys.Where(p => !string.IsNullOrWhiteSpace(p.OsmId)).Select(p => p.OsmId!),
            StringComparer.OrdinalIgnoreCase);

        var toInsert = new List<Place>();

        // 1. Curated flagship Šumava places
        var kasperk = await db.Places.FirstOrDefaultAsync(
            p => p.SlugCs == "hrad-kasperk" && p.WikidataQid == "Q1737563",
            ct);
        if (kasperk is not null)
        {
            kasperk.WikidataQid = "Q1012637";
            await db.SaveChangesAsync(ct);
        }

        foreach (var seed in SumavaSeedData.GetSeedPlaces())
        {
            if (existingSlugs.Contains(seed.SlugCs))
            {
                continue;
            }

            existingSlugs.Add(seed.SlugCs);
            existingSlugs.Add(seed.SlugEn);
            if (!string.IsNullOrWhiteSpace(seed.WikidataQid))
            {
                existingQids.Add(seed.WikidataQid);
            }

            toInsert.Add(seed);
        }

        // 2. Harvested Wikidata Šumava Knowledge Graph (compressed .json.gz or plain .json)
        var dataDir = ResolveDataDir(contentRootPath);
        var wdRows = await LoadWikidataRowsAsync(dataDir, ct);
        foreach (var row in wdRows)
        {
            if (string.IsNullOrWhiteSpace(row.WikidataQid) || existingQids.Contains(row.WikidataQid))
            {
                continue;
            }

            var baseCs = Slugify(row.NameCs);
            var baseEn = Slugify(row.NameEn ?? row.NameCs);
            var slugCs = MakeUniqueSlug(baseCs, existingSlugs);
            var slugEn = string.Equals(baseCs, baseEn, StringComparison.OrdinalIgnoreCase)
                ? slugCs
                : MakeUniqueSlug(baseEn, existingSlugs);
            existingQids.Add(row.WikidataQid);

            var (imageUrl, imageSourceUrl) = BuildWikimediaImageUrls(row.ImageUrl);
            var category = NormalizeCategory(row.Category);
            var summaryCs = !string.IsNullOrWhiteSpace(row.SummaryCs)
                ? row.SummaryCs
                : BuildDefaultSummaryCs(category, row.Municipality, row.DissolvedYear, row.ElevationMeters);
            var summaryEn = !string.IsNullOrWhiteSpace(row.SummaryEn)
                ? row.SummaryEn
                : BuildDefaultSummaryEn(category, row.Municipality, row.DissolvedYear, row.ElevationMeters);

            toInsert.Add(new Place
            {
                Id = DeterministicGuid($"wd:{row.WikidataQid}"),
                SlugCs = slugCs,
                SlugEn = slugEn,
                Kind = PlaceKind.Attraction,
                Category = category,
                NameCs = Truncate(row.NameCs, 195),
                NameEn = Truncate(row.NameEn ?? row.NameCs, 195),
                NameDe = string.IsNullOrWhiteSpace(row.NameDe) ? null : Truncate(row.NameDe, 195),
                SummaryCs = summaryCs,
                SummaryEn = summaryEn,
                HistoryCs = string.Empty,
                HistoryEn = string.Empty,
                Latitude = row.Lat,
                Longitude = row.Lon,
                ElevationM = row.ElevationMeters,
                YearFounded = row.InceptionYear,
                YearDissolved = row.DissolvedYear,
                HistoricalEra = BuildEraLabel(row.InceptionYear, row.DissolvedYear),
                RegionArea = row.Municipality ?? "Šumava",
                Municipality = string.IsNullOrWhiteSpace(row.Municipality) ? null : Truncate(row.Municipality, 155),
                WikidataQid = row.WikidataQid,
                NpuId = string.IsNullOrWhiteSpace(row.NpuId) ? null : Truncate(row.NpuId, 60),
                WikipediaCsUrl = row.WikipediaCsUrl,
                WikipediaEnUrl = row.WikipediaEnUrl,
                ImageUrl = imageUrl,
                ImageAuthor = string.IsNullOrEmpty(imageUrl) ? string.Empty : "See Wikimedia Commons file page",
                ImageLicense = string.IsNullOrEmpty(imageUrl) ? string.Empty : "Wikimedia Commons license (see source)",
                ImageSourceUrl = imageSourceUrl,
                IsGameCandidate = false,
                UpdatedAt = DateTimeOffset.UtcNow,
            });
        }

        // 3. Harvested OpenStreetMap local Šumava farms, bakeries, breweries, and crafts
        var osmPath = Path.Combine(dataDir, "sumava-osm-producers.json");
        if (File.Exists(osmPath))
        {
            await using var stream = File.OpenRead(osmPath);
            var osmRows = await JsonSerializer.DeserializeAsync<List<OsmProducerRow>>(stream, _jsonOptions, ct) ?? [];
            foreach (var row in osmRows)
            {
                if (string.IsNullOrWhiteSpace(row.OsmId) || existingOsmIds.Contains(row.OsmId))
                {
                    continue;
                }

                if (!string.IsNullOrWhiteSpace(row.WikidataQid) && existingQids.Contains(row.WikidataQid))
                {
                    continue;
                }

                var baseCs = Slugify(row.NameCs);
                var baseEn = Slugify(row.NameEn ?? row.NameCs);
                var slugCs = MakeUniqueSlug(baseCs, existingSlugs);
                var slugEn = string.Equals(baseCs, baseEn, StringComparison.OrdinalIgnoreCase)
                    ? slugCs
                    : MakeUniqueSlug(baseEn, existingSlugs);
                existingOsmIds.Add(row.OsmId);

                var kind = string.Equals(row.Kind, "Craft", StringComparison.OrdinalIgnoreCase)
                    ? PlaceKind.Craft
                    : PlaceKind.Farm;
                var category = NormalizeCategory(row.Category);
                var (subCs, subEn) = LocalizeOsmSubcategory(row.Subcategory, category);

                toInsert.Add(new Place
                {
                    Id = DeterministicGuid($"osm:{row.OsmId}"),
                    SlugCs = slugCs,
                    SlugEn = slugEn,
                    Kind = kind,
                    Category = category,
                    Subcategory = row.Subcategory,
                    NameCs = Truncate(row.NameCs, 195),
                    NameEn = Truncate(row.NameEn ?? row.NameCs, 195),
                    NameDe = string.IsNullOrWhiteSpace(row.NameDe) ? null : Truncate(row.NameDe, 195),
                    SummaryCs = !string.IsNullOrWhiteSpace(row.Description)
                        ? row.Description
                        : $"Lokální šumavský podnik ({subCs}).",
                    SummaryEn = !string.IsNullOrWhiteSpace(row.Description)
                        ? row.Description
                        : $"Local Šumava producer ({subEn}).",
                    HistoryCs = string.Empty,
                    HistoryEn = string.Empty,
                    Latitude = row.Lat,
                    Longitude = row.Lon,
                    RegionArea = row.City ?? "Šumava",
                    Municipality = string.IsNullOrWhiteSpace(row.City) ? null : Truncate(row.City, 155),
                    WikidataQid = row.WikidataQid,
                    OsmId = row.OsmId,
                    WebsiteUrl = row.Website,
                    OpeningHours = row.OpeningHours,
                    Phone = row.Phone,
                    ProductsCs = [subCs],
                    ProductsEn = [subEn],
                    ImageUrl = string.Empty,
                    ImageAuthor = string.Empty,
                    ImageLicense = string.Empty,
                    ImageSourceUrl = $"https://www.openstreetmap.org/{row.OsmId}",
                    IsGameCandidate = false,
                    UpdatedAt = DateTimeOffset.UtcNow,
                });
            }
        }

        if (toInsert.Count > 0)
        {
            for (var offset = 0; offset < toInsert.Count; offset += _batchSize)
            {
                var batch = toInsert.Skip(offset).Take(_batchSize).ToList();
                await db.Places.AddRangeAsync(batch, ct);
                await db.SaveChangesAsync(ct);
                db.ChangeTracker.Clear();
            }
        }
    }

    private static async Task<List<WikidataRow>> LoadWikidataRowsAsync(string dataDir, CancellationToken ct)
    {
        var gzPath = Path.Combine(dataDir, "sumava-wikidata.json.gz");
        if (File.Exists(gzPath))
        {
            await using var fileStream = File.OpenRead(gzPath);
            await using var gzipStream = new GZipStream(fileStream, CompressionMode.Decompress);
            return await JsonSerializer.DeserializeAsync<List<WikidataRow>>(gzipStream, _jsonOptions, ct) ?? [];
        }

        var jsonPath = Path.Combine(dataDir, "sumava-wikidata.json");
        if (File.Exists(jsonPath))
        {
            await using var stream = File.OpenRead(jsonPath);
            return await JsonSerializer.DeserializeAsync<List<WikidataRow>>(stream, _jsonOptions, ct) ?? [];
        }

        return [];
    }

    private static async Task EnsureSemanticColumnsExistAsync(AppDbContext db, CancellationToken ct)
    {
        if (!db.Database.IsRelational())
        {
            return;
        }

        const string sql = """
            ALTER TABLE "Places" ADD COLUMN IF NOT EXISTS "NameDe" character varying(200);
            ALTER TABLE "Places" ADD COLUMN IF NOT EXISTS "YearDissolved" integer;
            ALTER TABLE "Places" ADD COLUMN IF NOT EXISTS "Municipality" character varying(160);
            ALTER TABLE "Places" ADD COLUMN IF NOT EXISTS "NpuId" character varying(64);
            ALTER TABLE "Places" ADD COLUMN IF NOT EXISTS "WikipediaCsUrl" text;
            ALTER TABLE "Places" ADD COLUMN IF NOT EXISTS "WikipediaEnUrl" text;
            ALTER TABLE "Places" ADD COLUMN IF NOT EXISTS "Subcategory" text;
            ALTER TABLE "Places" ADD COLUMN IF NOT EXISTS "Phone" text;
            CREATE INDEX IF NOT EXISTS "IX_Places_WikidataQid" ON "Places" ("WikidataQid");
            CREATE INDEX IF NOT EXISTS "IX_Places_Municipality" ON "Places" ("Municipality");
            CREATE INDEX IF NOT EXISTS "IX_Places_NpuId" ON "Places" ("NpuId");
            """;

        await db.Database.ExecuteSqlRawAsync(sql, ct);
    }

    private static string ResolveDataDir(string contentRootPath)
    {
        var binPath = Path.Combine(AppContext.BaseDirectory, "Infrastructure", "Persistence", "Data");
        if (Directory.Exists(binPath))
        {
            return binPath;
        }

        return Path.Combine(contentRootPath, "Infrastructure", "Persistence", "Data");
    }

    private static (string ImageUrl, string SourceUrl) BuildWikimediaImageUrls(string? rawUrl)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
        {
            return (string.Empty, string.Empty);
        }

        var normalized = rawUrl.Replace("http://", "https://", StringComparison.OrdinalIgnoreCase);
        const string marker = "/Special:FilePath/";
        var idx = normalized.IndexOf(marker, StringComparison.OrdinalIgnoreCase);
        if (idx >= 0)
        {
            var fileName = normalized[(idx + marker.Length)..].Split('?')[0];
            var thumbUrl = $"{normalized.Split('?')[0]}?width=960";
            var filePage = $"https://commons.wikimedia.org/wiki/File:{fileName}";
            return (thumbUrl, filePage);
        }

        return (normalized, normalized);
    }

    private static string NormalizeCategory(string? raw) => raw?.ToLowerInvariant() switch
    {
        "vanished-village" or "vanished-villages" => "vanished-villages",
        "castle" or "castles" => "castles",
        "lake" or "lakes" => "lakes",
        "peak" or "peaks" => "peaks",
        "viewpoint" or "viewpoints" => "viewpoints",
        "sacral" => "sacral",
        "nature" => "nature",
        "technical" => "technical",
        "settlements" => "settlements",
        "monument" or "monuments" => "monuments",
        "farm" or "farms" => "farms",
        "brewery" or "breweries" => "breweries",
        "bakery" or "bakeries" => "bakeries",
        "craft" or "crafts" => "crafts",
        _ => "monuments",
    };

    private static string BuildDefaultSummaryCs(string? cat, string? muni, int? dissolved, int? elev) => cat switch
    {
        "vanished-villages" => dissolved.HasValue
            ? $"Zaniklá šumavská obec{(muni is not null ? $" v oblasti {muni}" : "")}, zanikla kolem roku {dissolved}."
            : $"Zaniklá šumavská osada{(muni is not null ? $" v oblasti {muni}" : "")} ze sémantického grafu Wikidat.",
        "castles" => $"Historický hrad nebo zřícenina{(muni is not null ? $" u obce {muni}" : " na Šumavě")}.",
        "peaks" => $"Šumavský vrchol{(elev.HasValue ? $" ({elev} m n. m.)" : "")}{(muni is not null ? $" v oblasti {muni}" : "")}.",
        "viewpoints" => $"Rozhledna a vyhlídkový bod{(muni is not null ? $" u obce {muni}" : " na Šumavě")}.",
        "sacral" => $"Sakrální památka{(muni is not null ? $" v obci {muni}" : " na Šumavě")} ze sémantického grafu.",
        "nature" => $"Přírodní lokalita{(muni is not null ? $" v oblasti {muni}" : " na Šumavě")} ze sémantického grafu.",
        "technical" => $"Technická památka nebo muzeum{(muni is not null ? $" v obci {muni}" : " na Šumavě")}.",
        "settlements" => $"Šumavská obec nebo osada{(muni is not null ? $" ({muni})" : "")} ze sémantického grafu.",
        _ => $"Kulturní památka{(muni is not null ? $" v obci {muni}" : " na Šumavě")} ze sémantického webu.",
    };

    private static string BuildDefaultSummaryEn(string? cat, string? muni, int? dissolved, int? elev) => cat switch
    {
        "vanished-villages" => dissolved.HasValue
            ? $"Vanished Šumava village{(muni is not null ? $" near {muni}" : "")}, dissolved around {dissolved}."
            : $"Vanished Šumava settlement{(muni is not null ? $" near {muni}" : "")} from the Wikidata Knowledge Graph.",
        "castles" => $"Historic castle or ruin{(muni is not null ? $" near {muni}" : " in Šumava")}.",
        "peaks" => $"Šumava mountain peak{(elev.HasValue ? $" ({elev} m)" : "")}{(muni is not null ? $" near {muni}" : "")}.",
        "viewpoints" => $"Lookout tower and viewpoint{(muni is not null ? $" near {muni}" : " in Šumava")}.",
        "sacral" => $"Sacral heritage site{(muni is not null ? $" in {muni}" : " in Šumava")} from the Wikidata Knowledge Graph.",
        "nature" => $"Natural landmark{(muni is not null ? $" near {muni}" : " in Šumava")} from the Wikidata Knowledge Graph.",
        "technical" => $"Technical heritage site or museum{(muni is not null ? $" in {muni}" : " in Šumava")}.",
        "settlements" => $"Šumava village or settlement{(muni is not null ? $" ({muni})" : "")} from the Wikidata Knowledge Graph.",
        _ => $"Czech heritage site{(muni is not null ? $" in {muni}" : " in Šumava")} linked via Wikidata.",
    };

    private static string? BuildEraLabel(int? inception, int? dissolved) => (inception, dissolved) switch
    {
        (not null, not null) => $"{inception}–{dissolved}",
        (not null, null) => $"od {inception}",
        (null, not null) => $"zaniklo {dissolved}",
        _ => null,
    };

    private static string MakeUniqueSlug(string baseSlug, HashSet<string> existing)
    {
        var candidate = Truncate(baseSlug, 145);
        if (existing.Add(candidate))
        {
            return candidate;
        }

        for (var i = 2; i < 500; i++)
        {
            var next = $"{Truncate(candidate, 138)}-{i}";
            if (existing.Add(next))
            {
                return next;
            }
        }

        var fallback = $"{Truncate(candidate, 120)}-{Guid.NewGuid():N}"[..150];
        existing.Add(fallback);
        return fallback;
    }

    private static string Slugify(string input)
    {
        var normalized = input.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(normalized.Length);
        foreach (var ch in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
            {
                sb.Append(ch);
            }
        }

        var ascii = sb.ToString().Normalize(NormalizationForm.FormC).ToLowerInvariant();
        var slug = NonAlphaNumRegex().Replace(ascii, "-").Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? "entity" : slug;
    }

    private static string Truncate(string s, int maxLen) =>
        s.Length <= maxLen ? s : s[..maxLen];

    private static Guid DeterministicGuid(string key)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(key));
        return new Guid(hash.AsSpan(0, 16));
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphaNumRegex();

    private sealed record WikidataRow(
        string WikidataQid,
        string NameCs,
        string? NameEn,
        string? NameDe,
        string? SummaryCs,
        string? SummaryEn,
        string? Category,
        double Lat,
        double Lon,
        int? ElevationMeters,
        int? InceptionYear,
        int? DissolvedYear,
        string? NpuId,
        string? Municipality,
        string? ImageUrl,
        string? WikipediaCsUrl,
        string? WikipediaEnUrl);

    private sealed record OsmProducerRow(
        string OsmId,
        string NameCs,
        string? NameEn,
        string? NameDe,
        string? Kind,
        string? Category,
        string? Subcategory,
        double Lat,
        double Lon,
        string? City,
        string? Website,
        string? OpeningHours,
        string? Phone,
        string? WikidataQid,
        string? Description);
}
