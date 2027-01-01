using Microsoft.Extensions.Caching.Hybrid;

namespace PokladySumavy.Api.Infrastructure.Caching;

public interface IAppCache
{
    ValueTask<T> GetOrCreateAsync<T>(
        string key,
        Func<CancellationToken, ValueTask<T>> factory,
        TimeSpan expiration,
        CancellationToken cancellationToken = default);
}

public sealed class HybridAppCache(HybridCache hybridCache) : IAppCache
{
    public ValueTask<T> GetOrCreateAsync<T>(
        string key,
        Func<CancellationToken, ValueTask<T>> factory,
        TimeSpan expiration,
        CancellationToken cancellationToken = default)
    {
        var options = new HybridCacheEntryOptions
        {
            Expiration = expiration,
            LocalCacheExpiration = expiration,
        };

        return hybridCache.GetOrCreateAsync(
            key,
            factory,
            options,
            cancellationToken: cancellationToken);
    }
}
