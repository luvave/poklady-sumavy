using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using PokladySumavy.Api.Infrastructure.Persistence;

namespace PokladySumavy.Api.Infrastructure.Sync;

public sealed class SyncOptions
{
    public const string SectionName = "KnowledgeGraphSync";

    public bool Enabled { get; set; } = true;
    public int RunHourUtc { get; set; } = 23; // 00:00 CET
    public int RunMinuteUtc { get; set; }
    public int ProducerEnrichmentBatchSize { get; set; } = 40;
}

public sealed record SyncReport(
    string SourceName,
    int RecordsProcessed,
    DateTimeOffset CompletedAtUtc,
    bool Succeeded,
    string? ErrorMessage = null);

public interface ISumavaDataSource
{
    string Name { get; }
    Task<SyncReport> SyncAsync(AppDbContext db, string contentRootPath, CancellationToken ct);
}

public sealed class SnapshotKnowledgeGraphSource : ISumavaDataSource
{
    public string Name => "Wikidata+OSM Snapshot";

    public async Task<SyncReport> SyncAsync(AppDbContext db, string contentRootPath, CancellationToken ct)
    {
        var before = await db.Places.CountAsync(ct);
        await KnowledgeGraphLoader.SeedAllAsync(db, contentRootPath, ct);
        var after = await db.Places.CountAsync(ct);
        return new SyncReport(Name, Math.Max(0, after - before), DateTimeOffset.UtcNow, true);
    }
}

public sealed class SumavaSyncOrchestrator(
    IEnumerable<ISumavaDataSource> sources,
    IServiceScopeFactory scopeFactory,
    IHostEnvironment environment,
    ILogger<SumavaSyncOrchestrator> logger)
{
    public async Task<IReadOnlyList<SyncReport>> RunAllAsync(CancellationToken ct)
    {
        var reports = new List<SyncReport>();
        foreach (var source in sources)
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var report = await source.SyncAsync(db, environment.ContentRootPath, ct);
                reports.Add(report);
                logger.LogInformation(
                    "Knowledge graph sync source {Source} completed: {Count} new records.",
                    report.SourceName,
                    report.RecordsProcessed);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Knowledge graph sync source {Source} failed.", source.Name);
                reports.Add(new SyncReport(source.Name, 0, DateTimeOffset.UtcNow, false, ex.Message));
            }
        }

        return reports;
    }
}

public sealed class MidnightKnowledgeGraphSyncService(
    SumavaSyncOrchestrator orchestrator,
    IOptions<SyncOptions> options,
    ILogger<MidnightKnowledgeGraphSyncService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var cfg = options.Value;
        if (!cfg.Enabled)
        {
            logger.LogInformation("Midnight knowledge graph sync worker is disabled by configuration.");
            return;
        }

        while (!stoppingToken.IsCancellationRequested)
        {
            var delay = ComputeDelayUntilNextRun(DateTimeOffset.UtcNow, cfg.RunHourUtc, cfg.RunMinuteUtc);
            logger.LogInformation("Next scheduled knowledge graph sync in {Delay}.", delay);

            try
            {
                await Task.Delay(delay, stoppingToken);
                await orchestrator.RunAllAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Unexpected failure in midnight knowledge graph sync worker.");
                await Task.Delay(TimeSpan.FromMinutes(15), stoppingToken);
            }
        }
    }

    public static TimeSpan ComputeDelayUntilNextRun(DateTimeOffset nowUtc, int targetHourUtc, int targetMinuteUtc)
    {
        var next = new DateTimeOffset(
            nowUtc.Year,
            nowUtc.Month,
            nowUtc.Day,
            Math.Clamp(targetHourUtc, 0, 23),
            Math.Clamp(targetMinuteUtc, 0, 59),
            0,
            TimeSpan.Zero);

        if (next <= nowUtc)
        {
            next = next.AddDays(1);
        }

        return next - nowUtc;
    }
}
