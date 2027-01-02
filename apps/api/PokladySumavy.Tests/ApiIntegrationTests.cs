using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using PokladySumavy.Api.Features.Game;
using PokladySumavy.Api.Features.Passport;
using PokladySumavy.Api.Features.Places;
using PokladySumavy.Api.Features.Places.ListCategories;
using PokladySumavy.Api.Features.Places.ListPlaces;

namespace PokladySumavy.Tests;

public sealed class CustomApiFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = $"PokladyTest_{Guid.NewGuid():N}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:DefaultConnection", string.Empty);
        builder.UseSetting("InMemoryDatabaseName", _dbName);
        builder.UseSetting("Auth:AllowDevelopmentHeaderAuth", "true");
    }
}

public sealed class ApiIntegrationTests(CustomApiFactory factory) : IClassFixture<CustomApiFactory>
{
    [Fact]
    public async Task Healthz_ReturnsOk()
    {
        var client = factory.CreateClient();
        var response = await client.GetAsync("/healthz");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task ListPlaces_ReturnsSeededAttractionsAndFarms()
    {
        var client = factory.CreateClient();
        var payload = await client.GetFromJsonAsync<ListPlacesResponse>("/api/v1/places");

        Assert.NotNull(payload);
        Assert.True(payload.TotalCount >= 18);
        Assert.Contains(payload.Items, p => p.SlugCs == "cerne-jezero" && p.Kind == "attraction");
        Assert.Contains(payload.Items, p => p.SlugCs == "farma-srni-syrarna" && p.Kind == "farm");
    }

    [Fact]
    public async Task GetPlaceBySlug_SupportsBothCzechAndEnglishSlugs_WithNearbyProducersWithin10Km()
    {
        var client = factory.CreateClient();
        var csDetail = await client.GetFromJsonAsync<PlaceDetailDto>("/api/v1/places/hrad-kasperk");
        var enDetail = await client.GetFromJsonAsync<PlaceDetailDto>("/api/v1/places/kasperk-castle");

        Assert.NotNull(csDetail);
        Assert.NotNull(enDetail);
        Assert.Equal(csDetail.Id, enDetail.Id);
        Assert.NotEmpty(csDetail.NearbyProducers);
        Assert.All(csDetail.NearbyProducers, p => Assert.True(p.DistanceKm is <= 10.0));
        Assert.StartsWith("https://mapy.cz/turisticka?", csDetail.MapyCzUrl);
        Assert.False(string.IsNullOrWhiteSpace(csDetail.Media.License));
    }

    [Fact]
    public async Task ListCategories_ReturnsProgrammaticSeoCategories()
    {
        var client = factory.CreateClient();
        var categories = await client.GetFromJsonAsync<List<CategoryDto>>("/api/v1/categories");

        Assert.NotNull(categories);
        Assert.Contains(categories, c => c.SlugCs == "zanikle-obce" && c.PlaceCount >= 2);
        Assert.Contains(categories, c => c.SlugEn == "local-farms" && c.PlaceCount >= 3);
    }

    [Fact]
    public async Task DailyGame_ReturnsFiveRounds_RejectsUnlistedPlace_AndScoresExactGuessAt1000()
    {
        var client = factory.CreateClient();
        var daily = await client.GetFromJsonAsync<DailyGameResponse>("/api/v1/game/daily");

        Assert.NotNull(daily);
        Assert.Equal(5, daily.Rounds.Count);

        var allPlaces = await client.GetFromJsonAsync<ListPlacesResponse>("/api/v1/places");
        Assert.NotNull(allPlaces);

        var firstRoundPlace = allPlaces.Items.First(p => p.Id == daily.Rounds[0].PlaceId);
        var guessRes = await client.PostAsJsonAsync("/api/v1/game/daily/guess", new SubmitGuessRequest(
            PlaceId: firstRoundPlace.Id,
            GuessedLatitude: firstRoundPlace.Latitude,
            GuessedLongitude: firstRoundPlace.Longitude));

        Assert.Equal(HttpStatusCode.OK, guessRes.StatusCode);
        var scored = await guessRes.Content.ReadFromJsonAsync<SubmitGuessResponse>();
        Assert.NotNull(scored);
        Assert.Equal(1000, scored.Score);
        Assert.True(scored.DistanceKm < 0.1);

        var farmId = Guid.Parse("20000000-0000-0000-0000-000000000001");
        var badGuessRes = await client.PostAsJsonAsync("/api/v1/game/daily/guess", new SubmitGuessRequest(
            PlaceId: farmId,
            GuessedLatitude: 49.0869,
            GuessedLongitude: 13.4806));
        Assert.Equal(HttpStatusCode.BadRequest, badGuessRes.StatusCode);
    }

    [Fact]
    public async Task Passport_SupportsFavorites_CheckIns_GdprConsent_Export_NoStore_AndErasure()
    {
        var client = factory.CreateClient();
        var unauthRes = await client.GetAsync("/api/v1/me/passport");
        Assert.Equal(HttpStatusCode.Unauthorized, unauthRes.StatusCode);

        client.DefaultRequestHeaders.Add("X-Dev-User-Id", "user_test_lukas");
        var placeId = Guid.Parse("10000000-0000-0000-0000-000000000006");

        var favRes = await client.PostAsync($"/api/v1/me/favorites/{placeId}", null);
        Assert.Equal(HttpStatusCode.NoContent, favRes.StatusCode);

        var checkInRes = await client.PostAsJsonAsync("/api/v1/me/checkins",
            new CreateCheckInRequest(placeId, new DateOnly(2027, 1, 1), "Great view of Šumava!"));
        Assert.Equal(HttpStatusCode.Created, checkInRes.StatusCode);
        Assert.NotNull(checkInRes.Headers.Location);

        var createdCheckInRes = await client.GetAsync(checkInRes.Headers.Location);
        Assert.Equal(HttpStatusCode.OK, createdCheckInRes.StatusCode);

        var consentRes = await client.PostAsJsonAsync("/api/v1/me/consent",
            new RecordConsentRequest("1.0", "1.0", false));
        Assert.Equal(HttpStatusCode.OK, consentRes.StatusCode);

        var passportHttp = await client.GetAsync("/api/v1/me/passport");
        Assert.Equal(HttpStatusCode.OK, passportHttp.StatusCode);
        Assert.True(passportHttp.Headers.CacheControl?.NoStore);

        var passport = await passportHttp.Content.ReadFromJsonAsync<PassportResponse>();
        Assert.NotNull(passport);
        Assert.Single(passport.Favorites);
        Assert.Single(passport.CheckIns);
        Assert.NotNull(passport.Consent);
        Assert.Equal(4, passport.Challenges.Count);

        var exportRes = await client.GetAsync("/api/v1/me/export");
        Assert.Equal(HttpStatusCode.OK, exportRes.StatusCode);
        Assert.True(exportRes.Headers.CacheControl?.NoStore);

        var deleteRes = await client.DeleteAsync("/api/v1/me/account");
        Assert.Equal(HttpStatusCode.NoContent, deleteRes.StatusCode);

        var afterDelete = await client.GetFromJsonAsync<PassportResponse>("/api/v1/me/passport");
        Assert.NotNull(afterDelete);
        Assert.Empty(afterDelete.Favorites);
        Assert.Empty(afterDelete.CheckIns);
        Assert.Null(afterDelete.Consent);
    }
}
