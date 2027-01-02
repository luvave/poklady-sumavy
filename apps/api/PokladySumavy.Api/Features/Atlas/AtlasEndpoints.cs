using System.Globalization;
using System.Text;
using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Infrastructure.Caching;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Atlas;

public sealed record AtlasGeoJsonGeometry(string Type, double[] Coordinates);

public sealed record AtlasGeoJsonProperties(
    string SlugCs,
    string SlugEn,
    string NameCs,
    string NameEn,
    string? NameDe,
    string Kind,
    string Category,
    string? Municipality,
    int? Year,
    int? ElevationM,
    bool HasImage,
    bool HasWikidata,
    bool HasNpu);

public sealed record AtlasGeoJsonFeature(
    string Type,
    AtlasGeoJsonGeometry Geometry,
    AtlasGeoJsonProperties Properties);

public sealed record AtlasGeoJsonCollection(
    string Type,
    int TotalCount,
    IReadOnlyList<AtlasGeoJsonFeature> Features);

public sealed record AtlasSearchHit(
    string SlugCs,
    string SlugEn,
    string NameCs,
    string NameEn,
    string? NameDe,
    string Kind,
    string Category,
    string? Municipality,
    int? Year,
    double Latitude,
    double Longitude,
    string? WikidataQid,
    string? NpuId);

public sealed class AtlasEndpoints : IEndpoint
{
    private static readonly HashSet<string> _allowedCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        "all",
        "vanished-villages",
        "vanished_village",
        "monuments",
        "castles",
        "castle",
        "castle_ruin",
        "peaks",
        "peak",
        "mountain_peak",
        "lakes",
        "glacial_lake",
        "viewpoints",
        "sacral",
        "nature",
        "technical",
        "settlements",
        "farms",
        "local_farm",
        "breweries",
        "bakeries",
        "crafts",
        "glassmaking",
    };

    private static readonly HashSet<string> _allowedKinds = new(StringComparer.OrdinalIgnoreCase)
    {
        "all",
        "attraction",
        "farm",
        "craft",
    };

    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/atlas/geojson", async (
            string? category,
            string? kind,
            AppDbContext db,
            IAppCache cache,
            HttpContext httpContext,
            CancellationToken ct) =>
        {
            var rawCat = category?.Trim().ToLowerInvariant();
            var rawKind = kind?.Trim().ToLowerInvariant();

            if (!string.IsNullOrEmpty(rawCat) && !_allowedCategories.Contains(rawCat))
            {
                return Results.Ok(new AtlasGeoJsonCollection("FeatureCollection", 0, []));
            }

            if (!string.IsNullOrEmpty(rawKind) && !_allowedKinds.Contains(rawKind))
            {
                return Results.Ok(new AtlasGeoJsonCollection("FeatureCollection", 0, []));
            }

            var catKey = string.IsNullOrEmpty(rawCat) ? "all" : rawCat;
            var kindKey = string.IsNullOrEmpty(rawKind) ? "all" : rawKind;
            var cacheKey = $"atlas:geojson:v1:{catKey}:{kindKey}";

            var result = await cache.GetOrCreateAsync(
                cacheKey,
                async token =>
                {
                    var query = db.Places.AsNoTracking().AsQueryable();

                    if (catKey != "all")
                    {
                        query = query.Where(p => p.Category.ToLower() == catKey);
                    }

                    if (kindKey != "all")
                    {
                        query = query.Where(p => p.Kind.ToString().ToLower() == kindKey);
                    }

                    var rows = await query
                        .Select(p => new
                        {
                            p.SlugCs,
                            p.SlugEn,
                            p.NameCs,
                            p.NameEn,
                            p.NameDe,
                            p.Kind,
                            p.Category,
                            p.Municipality,
                            p.YearDissolved,
                            p.YearFounded,
                            p.ElevationM,
                            p.Latitude,
                            p.Longitude,
                            HasImage = !string.IsNullOrEmpty(p.ImageUrl),
                            HasWikidata = p.WikidataQid != null && p.WikidataQid != "",
                            HasNpu = p.NpuId != null && p.NpuId != "",
                        })
                        .ToListAsync(token);

                    var features = rows
                        .Select(r => new AtlasGeoJsonFeature(
                            Type: "Feature",
                            Geometry: new AtlasGeoJsonGeometry("Point", [r.Longitude, r.Latitude]),
                            Properties: new AtlasGeoJsonProperties(
                                SlugCs: r.SlugCs,
                                SlugEn: r.SlugEn,
                                NameCs: r.NameCs,
                                NameEn: r.NameEn,
                                NameDe: r.NameDe,
                                Kind: r.Kind.ToString().ToLowerInvariant(),
                                Category: r.Category,
                                Municipality: r.Municipality,
                                Year: r.YearDissolved ?? r.YearFounded,
                                ElevationM: r.ElevationM,
                                HasImage: r.HasImage,
                                HasWikidata: r.HasWikidata,
                                HasNpu: r.HasNpu)))
                        .ToList();

                    return new AtlasGeoJsonCollection("FeatureCollection", features.Count, features);
                },
                TimeSpan.FromMinutes(30),
                ct);

            httpContext.Response.Headers.CacheControl = "public, max-age=300";
            return Results.Ok(result);
        })
        .WithName("GetAtlasGeoJson")
        .WithTags("Atlas")
        .Produces<AtlasGeoJsonCollection>(StatusCodes.Status200OK);

        app.MapGet("/api/v1/atlas/search", async (
            string? q,
            string? category,
            int? limit,
            AppDbContext db,
            IAppCache cache,
            CancellationToken ct) =>
        {
            var term = NormalizeSearch(q);
            var take = Math.Clamp(limit ?? 16, 1, 50);

            var all = await cache.GetOrCreateAsync(
                "atlas:search-index:v1",
                async token =>
                {
                    var items = await db.Places
                        .AsNoTracking()
                        .Select(p => new
                        {
                            p.SlugCs,
                            p.SlugEn,
                            p.NameCs,
                            p.NameEn,
                            p.NameDe,
                            Kind = p.Kind.ToString().ToLowerInvariant(),
                            p.Category,
                            p.Municipality,
                            Year = p.YearDissolved ?? p.YearFounded,
                            p.Latitude,
                            p.Longitude,
                            p.WikidataQid,
                            p.NpuId,
                            HasImage = !string.IsNullOrEmpty(p.ImageUrl),
                        })
                        .ToListAsync(token);

                    return items.Select(i => new SearchIndexEntry(
                        Hit: new AtlasSearchHit(
                            i.SlugCs,
                            i.SlugEn,
                            i.NameCs,
                            i.NameEn,
                            i.NameDe,
                            i.Kind,
                            i.Category,
                            i.Municipality,
                            i.Year,
                            i.Latitude,
                            i.Longitude,
                            i.WikidataQid,
                            i.NpuId),
                        SearchableName: NormalizeSearch($"{i.NameCs} {i.NameEn} {i.NameDe}"),
                        SearchableMeta: NormalizeSearch($"{i.Municipality} {i.WikidataQid} {i.NpuId} {i.Category}"),
                        HasImage: i.HasImage)).ToList();
                },
                TimeSpan.FromMinutes(30),
                ct);

            var catFilter = category?.Trim().ToLowerInvariant();
            IEnumerable<SearchIndexEntry> filtered = all;
            if (!string.IsNullOrWhiteSpace(catFilter) && catFilter != "all")
            {
                filtered = filtered.Where(x => x.Hit.Category == catFilter);
            }

            if (string.IsNullOrEmpty(term))
            {
                var featured = filtered
                    .OrderByDescending(x => x.HasImage)
                    .ThenBy(x => x.Hit.Category == "vanished-villages" ? 0 : 1)
                    .Take(take)
                    .Select(x => x.Hit)
                    .ToList();
                return Results.Ok(featured);
            }

            var hits = filtered
                .Select(x => new
                {
                    Entry = x,
                    Score = x.SearchableName.StartsWith(term, StringComparison.Ordinal) ? 3
                        : x.SearchableName.Contains(term, StringComparison.Ordinal) ? 2
                        : x.SearchableMeta.Contains(term, StringComparison.Ordinal) ? 1
                        : 0,
                })
                .Where(x => x.Score > 0)
                .OrderByDescending(x => x.Score)
                .ThenByDescending(x => x.Entry.HasImage)
                .Take(take)
                .Select(x => x.Entry.Hit)
                .ToList();

            return Results.Ok(hits);
        })
        .WithName("SearchAtlas")
        .WithTags("Atlas")
        .Produces<IReadOnlyList<AtlasSearchHit>>(StatusCodes.Status200OK);
    }

    private static string NormalizeSearch(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return string.Empty;
        }

        var formD = input.Trim().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(formD.Length);
        foreach (var ch in formD)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
            {
                sb.Append(char.ToLowerInvariant(ch));
            }
        }

        return sb.ToString().Normalize(NormalizationForm.FormC);
    }

    private sealed record SearchIndexEntry(
        AtlasSearchHit Hit,
        string SearchableName,
        string SearchableMeta,
        bool HasImage);
}
