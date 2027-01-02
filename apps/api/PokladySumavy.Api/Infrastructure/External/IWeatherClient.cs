using System.Globalization;
using System.Text.Json;
using PokladySumavy.Api.Infrastructure.Caching;

namespace PokladySumavy.Api.Infrastructure.External;

public sealed record WeatherForecastDto(
    double TemperatureC,
    double WindSpeedKmh,
    int WeatherCode,
    string Attribution,
    string AttributionUrl);

public interface IWeatherClient
{
    Task<WeatherForecastDto?> GetCurrentWeatherAsync(
        double latitude,
        double longitude,
        CancellationToken cancellationToken = default);
}

public sealed class OpenMeteoWeatherClient(
    HttpClient httpClient,
    IAppCache cache,
    ILogger<OpenMeteoWeatherClient> logger) : IWeatherClient
{
    public async Task<WeatherForecastDto?> GetCurrentWeatherAsync(
        double latitude,
        double longitude,
        CancellationToken cancellationToken = default)
    {
        var latKey = Math.Round(latitude, 2).ToString("0.00", CultureInfo.InvariantCulture);
        var lonKey = Math.Round(longitude, 2).ToString("0.00", CultureInfo.InvariantCulture);
        var cacheKey = $"weather:{latKey}:{lonKey}";

        return await cache.GetOrCreateAsync<WeatherForecastDto?>(
            cacheKey,
            async ct =>
            {
                try
                {
                    var url =
                        $"https://api.open-meteo.com/v1/forecast?latitude={latKey}&longitude={lonKey}&current=temperature_2m,wind_speed_10m,weather_code&timezone=Europe%2FPrague";
                    using var response = await httpClient.GetAsync(url, ct);
                    if (!response.IsSuccessStatusCode)
                    {
                        return null;
                    }

                    await using var stream = await response.Content.ReadAsStreamAsync(ct);
                    using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
                    if (!doc.RootElement.TryGetProperty("current", out var current))
                    {
                        return null;
                    }

                    return new WeatherForecastDto(
                        TemperatureC: current.GetProperty("temperature_2m").GetDouble(),
                        WindSpeedKmh: current.GetProperty("wind_speed_10m").GetDouble(),
                        WeatherCode: current.GetProperty("weather_code").GetInt32(),
                        Attribution: "Weather data by Open-Meteo.com (CC BY 4.0)",
                        AttributionUrl: "https://open-meteo.com/");
                }
                catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
                {
                    logger.LogWarning(ex, "Open-Meteo weather lookup failed for {Lat},{Lon}", latKey, lonKey);
                    return null;
                }
            },
            TimeSpan.FromMinutes(30),
            cancellationToken);
    }
}
