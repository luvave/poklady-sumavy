using System.Net;
using System.Net.Sockets;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using PokladySumavy.Api.Domain;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Infrastructure.Sync;

public sealed partial class ProducerWebsiteEnrichmentSource(
    IOptions<SyncOptions> syncOptions,
    ILogger<ProducerWebsiteEnrichmentSource> logger) : ISumavaDataSource
{
    private static readonly HttpClient _safeHttpClient = CreateSafeHttpClient();

    public string Name => "Producer Public JSON-LD & OpenGraph";

    private static HttpClient CreateSafeHttpClient()
    {
        var handler = new SocketsHttpHandler
        {
            AllowAutoRedirect = false,
            ConnectTimeout = TimeSpan.FromSeconds(3),
            PooledConnectionLifetime = TimeSpan.FromMinutes(5),
        };
        var client = new HttpClient(handler)
        {
            Timeout = TimeSpan.FromSeconds(4),
        };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("PokladySumavy/1.0 (+https://poklady-sumavy.vercel.app)");
        return client;
    }

    public async Task<SyncReport> SyncAsync(AppDbContext db, string contentRootPath, CancellationToken ct)
    {
        var batchSize = Math.Clamp(syncOptions.Value.ProducerEnrichmentBatchSize, 5, 100);
        var candidates = await db.Places
            .Where(p =>
                (p.Kind == PlaceKind.Farm || p.Kind == PlaceKind.Craft) &&
                p.WebsiteUrl != null &&
                p.WebsiteUrl != "" &&
                (p.ImageUrl == null || p.ImageUrl == ""))
            .OrderBy(p => p.Id)
            .Take(batchSize)
            .ToListAsync(ct);

        if (candidates.Count == 0)
        {
            return new SyncReport(Name, 0, DateTimeOffset.UtcNow, true);
        }

        var updated = 0;

        foreach (var producer in candidates)
        {
            ct.ThrowIfCancellationRequested();
            if (string.IsNullOrWhiteSpace(producer.WebsiteUrl))
            {
                continue;
            }

            try
            {
                var metadata = await FetchPublicWebsiteMetadataAsync(producer.WebsiteUrl, TimeSpan.FromSeconds(4), ct);
                if (metadata is null)
                {
                    continue;
                }

                var changed = false;
                if (string.IsNullOrWhiteSpace(producer.ImageUrl) && !string.IsNullOrWhiteSpace(metadata.ImageUrl))
                {
                    producer.ImageUrl = metadata.ImageUrl;
                    producer.ImageAuthor = producer.NameCs;
                    producer.ImageLicense = "Public website preview (OpenGraph / Schema.org)";
                    producer.ImageSourceUrl = producer.WebsiteUrl;
                    changed = true;
                }

                if (metadata.Products.Count > 0)
                {
                    var items = metadata.Products.Take(6).ToArray();
                    producer.ProductsCs = items;
                    producer.ProductsEn = items;
                    changed = true;
                }

                if (changed)
                {
                    updated++;
                }
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                logger.LogDebug(ex, "Skipped producer enrichment for {Slug} ({Url}).", producer.SlugCs, producer.WebsiteUrl);
            }
        }

        if (updated > 0)
        {
            await db.SaveChangesAsync(ct);
        }

        return new SyncReport(Name, updated, DateTimeOffset.UtcNow, true);
    }

    public static async Task<ProducerWebMetadata?> FetchPublicWebsiteMetadataAsync(
        string websiteUrl,
        TimeSpan timeout,
        CancellationToken ct)
    {
        if (!Uri.TryCreate(websiteUrl, UriKind.Absolute, out var currentUri) ||
            currentUri.Scheme != Uri.UriSchemeHttps)
        {
            return null;
        }

        using var deadlineCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        deadlineCts.CancelAfter(timeout);
        var token = deadlineCts.Token;

        HttpResponseMessage? resp = null;
        try
        {
            for (var hop = 0; hop < 3; hop++)
            {
                if (!await IsPublicHttpsHostAsync(currentUri, token))
                {
                    return null;
                }

                resp?.Dispose();
                resp = await _safeHttpClient.GetAsync(currentUri, HttpCompletionOption.ResponseHeadersRead, token);

                if (resp.StatusCode is HttpStatusCode.MovedPermanently or HttpStatusCode.Found
                    or HttpStatusCode.SeeOther or HttpStatusCode.TemporaryRedirect or HttpStatusCode.PermanentRedirect)
                {
                    var location = resp.Headers.Location;
                    if (location is null || !Uri.TryCreate(currentUri, location, out var nextUri) ||
                        nextUri.Scheme != Uri.UriSchemeHttps)
                    {
                        return null;
                    }

                    currentUri = nextUri;
                    continue;
                }

                break;
            }

            if (resp is null || !resp.IsSuccessStatusCode)
            {
                return null;
            }

            var mediaType = resp.Content.Headers.ContentType?.MediaType;
            if (mediaType is not null && !mediaType.Contains("html", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            // Cap download size to 256 KB with strict cancellation token deadline
            await using var stream = await resp.Content.ReadAsStreamAsync(token);
            using var reader = new StreamReader(stream);
            var buffer = new char[262_144];
            var read = await reader.ReadBlockAsync(buffer.AsMemory(), token);
            var html = new string(buffer, 0, read);

            string? imageUrl = null;
            var products = new List<string>();
            var seenProducts = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            // 1. Extract public Schema.org JSON-LD Product / Offer / MenuItem / LocalBusiness image
            foreach (Match match in JsonLdRegex().Matches(html))
            {
                var rawJson = match.Groups[1].Value.Trim();
                if (string.IsNullOrWhiteSpace(rawJson))
                {
                    continue;
                }

                try
                {
                    using var doc = JsonDocument.Parse(rawJson);
                    ExtractFromJsonLdElement(doc.RootElement, currentUri, ref imageUrl, products, seenProducts);
                }
                catch
                {
                    // Ignore malformed JSON-LD blocks on third-party sites
                }
            }

            // 2. Fallback to public OpenGraph og:image meta tag
            if (string.IsNullOrWhiteSpace(imageUrl))
            {
                var ogMatch = OgImageRegex().Match(html);
                if (ogMatch.Success)
                {
                    imageUrl = ResolveAbsoluteHttpsUrl(ogMatch.Groups[1].Value, currentUri);
                }
            }

            if (string.IsNullOrWhiteSpace(imageUrl) && products.Count == 0)
            {
                return null;
            }

            return new ProducerWebMetadata(imageUrl, products);
        }
        finally
        {
            resp?.Dispose();
        }
    }

    private static async Task<bool> IsPublicHttpsHostAsync(Uri uri, CancellationToken ct)
    {
        if (uri.Scheme != Uri.UriSchemeHttps || string.IsNullOrWhiteSpace(uri.Host))
        {
            return false;
        }

        if (uri.IsLoopback || uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        IPAddress[] addresses;
        try
        {
            addresses = await Dns.GetHostAddressesAsync(uri.Host, ct);
        }
        catch
        {
            return false;
        }

        if (addresses.Length == 0)
        {
            return false;
        }

        return addresses.All(IsPublicIpAddress);
    }

    private static bool IsPublicIpAddress(IPAddress ip)
    {
        if (ip.IsIPv4MappedToIPv6)
        {
            ip = ip.MapToIPv4();
        }

        if (IPAddress.IsLoopback(ip) || ip.Equals(IPAddress.Any) || ip.Equals(IPAddress.IPv6Any))
        {
            return false;
        }

        if (ip.AddressFamily == AddressFamily.InterNetwork)
        {
            var b = ip.GetAddressBytes();
            return b[0] switch
            {
                0 or 10 or 127 => false,
                100 when b[1] is >= 64 and <= 127 => false, // CGNAT
                169 when b[1] == 254 => false,             // Link-local / cloud metadata
                172 when b[1] is >= 16 and <= 31 => false, // RFC1918
                192 when b[1] == 168 => false,             // RFC1918
                >= 224 => false,                           // Multicast & reserved
                _ => true,
            };
        }

        if (ip.AddressFamily == AddressFamily.InterNetworkV6)
        {
            if (ip.IsIPv6LinkLocal || ip.IsIPv6SiteLocal || ip.IsIPv6Multicast)
            {
                return false;
            }

            var b = ip.GetAddressBytes();
            if ((b[0] & 0xfe) == 0xfc) // fc00::/7 unique local
            {
                return false;
            }

            return true;
        }

        return false;
    }

    private static void ExtractFromJsonLdElement(
        JsonElement el,
        Uri baseUri,
        ref string? imageUrl,
        List<string> products,
        HashSet<string> seenProducts)
    {
        if (el.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in el.EnumerateArray())
            {
                ExtractFromJsonLdElement(item, baseUri, ref imageUrl, products, seenProducts);
            }

            return;
        }

        if (el.ValueKind != JsonValueKind.Object)
        {
            return;
        }

        if (el.TryGetProperty("@graph", out var graph))
        {
            ExtractFromJsonLdElement(graph, baseUri, ref imageUrl, products, seenProducts);
        }

        var typeStr = el.TryGetProperty("@type", out var tEl) ? tEl.ToString() : string.Empty;
        if (typeStr.Contains("Product", StringComparison.OrdinalIgnoreCase) ||
            typeStr.Contains("MenuItem", StringComparison.OrdinalIgnoreCase) ||
            typeStr.Contains("Offer", StringComparison.OrdinalIgnoreCase))
        {
            if (el.TryGetProperty("name", out var nameEl) && nameEl.ValueKind == JsonValueKind.String)
            {
                var cleaned = WebUtility.HtmlDecode(nameEl.GetString() ?? string.Empty).Trim();
                if (cleaned.Length is >= 2 and <= 60 && seenProducts.Add(cleaned))
                {
                    products.Add(cleaned);
                }
            }
        }

        if (string.IsNullOrWhiteSpace(imageUrl) && el.TryGetProperty("image", out var imgEl))
        {
            var candidate = imgEl.ValueKind switch
            {
                JsonValueKind.String => imgEl.GetString(),
                JsonValueKind.Array when imgEl.GetArrayLength() > 0 && imgEl[0].ValueKind == JsonValueKind.String => imgEl[0].GetString(),
                JsonValueKind.Object when imgEl.TryGetProperty("url", out var uEl) && uEl.ValueKind == JsonValueKind.String => uEl.GetString(),
                _ => null,
            };
            imageUrl = ResolveAbsoluteHttpsUrl(candidate, baseUri);
        }

        foreach (var propName in new[] { "makesOffer", "hasOfferCatalog", "itemListElement", "itemOffered" })
        {
            if (el.TryGetProperty(propName, out var nested))
            {
                ExtractFromJsonLdElement(nested, baseUri, ref imageUrl, products, seenProducts);
            }
        }
    }

    private static string? ResolveAbsoluteHttpsUrl(string? raw, Uri baseUri)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        var decoded = WebUtility.HtmlDecode(raw).Trim();
        if (Uri.TryCreate(baseUri, decoded, out var resolved) && resolved.Scheme == Uri.UriSchemeHttps)
        {
            return resolved.ToString();
        }

        return null;
    }

    [GeneratedRegex("<script[^>]*type=[\"']application/ld\\+json[\"'][^>]*>(.*?)</script>", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex JsonLdRegex();

    [GeneratedRegex("<meta[^>]*property=[\"']og:image[\"'][^>]*content=[\"']([^\"']+)[\"']", RegexOptions.IgnoreCase)]
    private static partial Regex OgImageRegex();
}

public sealed record ProducerWebMetadata(string? ImageUrl, IReadOnlyList<string> Products);
