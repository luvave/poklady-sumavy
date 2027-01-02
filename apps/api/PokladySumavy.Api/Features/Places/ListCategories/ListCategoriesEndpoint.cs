using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Features.Places.ListCategories;

public sealed record CategoryDto(
    string Key,
    string SlugCs,
    string SlugEn,
    string NameCs,
    string NameEn,
    string DescriptionCs,
    string DescriptionEn,
    int PlaceCount);

public sealed class ListCategoriesEndpoint : IEndpoint
{
    private static readonly IReadOnlyList<(string Key, string SlugCs, string SlugEn, string NameCs, string NameEn, string DescCs, string DescEn)> _definitions =
    [
        ("glacial_lake", "ledovcova-jezera", "glacial-lakes", "Ledovcová jezera", "Glacial Lakes",
            "Horská ledovcová jezera Šumavy z poslední doby ledové.",
            "Ice-age glacial cirque lakes across the Šumava ridge."),
        ("vanished_village", "zanikle-obce", "vanished-villages", "Zaniklé obce", "Vanished Villages",
            "Tiché louky a příběhy vysídlených šumavských osad po roce 1945.",
            "Quiet meadows and stories of Šumava settlements lost after 1945."),
        ("peak", "vrcholy-a-rozhledny", "peaks-and-lookouts", "Vrcholy a pralesy", "Peaks & Primeval Forests",
            "Nejvyšší výhledy, rozhledny a staleté šumavské pralesy.",
            "High-altitude lookouts, summits, and protected primeval forests."),
        ("castle", "hrady-a-zriceniny", "castles-and-ruins", "Hrady a zříceniny", "Castles & Ruins",
            "Královské hrady strážící Zlatou stezku i mohutné zříceniny Pošumaví.",
            "Royal castles guarding the Golden Path and dramatic Bohemian ruins."),
        ("farm_shop", "lokalni-farmy", "local-farms", "Lokální farmy a sýrárny", "Local Farms & Creameries",
            "Poctivé horské sýry, mléko ze dvora, med a bio potraviny přímo od sedláků.",
            "Farm-gate mountain cheeses, raw milk, forest honey, and organic produce."),
        ("bakery", "remeslne-pekarny", "artisan-bakeries", "Řemeslné pekárny", "Artisan Bakeries",
            "Kváskový žitný chléb a pravé šumavské borůvkové koláče.",
            "Sourdough rye loaves and wild Šumava bilberry pastries."),
        ("brewery", "minipivovary", "craft-breweries", "Horské minipivovary", "Mountain Craft Breweries",
            "Nefiltrovaná řemeslná piva vařená z měkké šumavské pramenité vody.",
            "Unfiltered microbrews crafted with soft Šumava mountain spring water."),
        ("craft", "regionalni-remesla", "regional-crafts", "Sklo a řemesla", "Glass & Regional Crafts",
            "Tradiční šumavské sklářství, ručně točená kamenina a regionální výrobky.",
            "Historic Šumava crystal glassmaking and wheel-thrown stoneware."),
    ];

    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/categories", async (AppDbContext db, CancellationToken ct) =>
        {
            var counts = await db.Places
                .AsNoTracking()
                .GroupBy(p => p.Category)
                .Select(g => new { Category = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.Category, x => x.Count, ct);

            var categories = _definitions
                .Select(d => new CategoryDto(
                    Key: d.Key,
                    SlugCs: d.SlugCs,
                    SlugEn: d.SlugEn,
                    NameCs: d.NameCs,
                    NameEn: d.NameEn,
                    DescriptionCs: d.DescCs,
                    DescriptionEn: d.DescEn,
                    PlaceCount: counts.GetValueOrDefault(d.Key, 0)))
                .ToList();

            return Results.Ok(categories);
        })
        .WithName("ListCategories")
        .WithTags("Categories")
        .Produces<IReadOnlyList<CategoryDto>>(StatusCodes.Status200OK);
    }
}
