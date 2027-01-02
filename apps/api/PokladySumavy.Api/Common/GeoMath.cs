using System.Globalization;

namespace PokladySumavy.Api.Common;

public static class GeoMath
{
    private const double _earthRadiusKm = 6371.0;

    public static double DistanceKm(double lat1, double lon1, double lat2, double lon2)
    {
        var dLat = ToRadians(lat2 - lat1);
        var dLon = ToRadians(lon2 - lon1);

        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return Math.Round(_earthRadiusKm * c, 2);
    }

    public static string BuildMapyCzDeepLink(double latitude, double longitude, string label)
    {
        var latStr = latitude.ToString("0.######", CultureInfo.InvariantCulture);
        var lonStr = longitude.ToString("0.######", CultureInfo.InvariantCulture);
        var encodedLabel = Uri.EscapeDataString(label);
        return $"https://mapy.cz/turisticka?x={lonStr}&y={latStr}&z=15&q={encodedLabel}";
    }

    public static int CalculateGuessScore(double distanceKm)
    {
        if (distanceKm <= 0.5)
        {
            return 1000;
        }

        var score = (int)Math.Round(1000 * Math.Exp(-distanceKm / 12.0));
        return Math.Clamp(score, 0, 1000);
    }

    private static double ToRadians(double degrees) => degrees * Math.PI / 180.0;
}
