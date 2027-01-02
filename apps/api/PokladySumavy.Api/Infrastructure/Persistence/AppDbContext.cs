using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Domain;

namespace PokladySumavy.Api.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Place> Places => Set<Place>();
    public DbSet<UserFavorite> UserFavorites => Set<UserFavorite>();
    public DbSet<UserCheckIn> UserCheckIns => Set<UserCheckIn>();
    public DbSet<UserConsent> UserConsents => Set<UserConsent>();
    public DbSet<DailyGameScore> DailyGameScores => Set<DailyGameScore>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Place>(entity =>
        {
            entity.HasKey(p => p.Id);
            entity.HasIndex(p => p.SlugCs).IsUnique();
            entity.HasIndex(p => p.SlugEn).IsUnique();
            entity.HasIndex(p => p.Category);
            entity.HasIndex(p => p.Kind);
            entity.HasIndex(p => p.WikidataQid);
            entity.HasIndex(p => p.Municipality);
            entity.HasIndex(p => p.NpuId);
            entity.Property(p => p.SlugCs).HasMaxLength(160);
            entity.Property(p => p.SlugEn).HasMaxLength(160);
            entity.Property(p => p.Category).HasMaxLength(64);
            entity.Property(p => p.NameCs).HasMaxLength(200);
            entity.Property(p => p.NameEn).HasMaxLength(200);
            entity.Property(p => p.NameDe).HasMaxLength(200);
            entity.Property(p => p.Municipality).HasMaxLength(160);
            entity.Property(p => p.NpuId).HasMaxLength(64);
        });

        modelBuilder.Entity<UserFavorite>(entity =>
        {
            entity.HasKey(f => new { f.UserId, f.PlaceId });
            entity.Property(f => f.UserId).HasMaxLength(128);
        });

        modelBuilder.Entity<UserCheckIn>(entity =>
        {
            entity.HasKey(c => c.Id);
            entity.HasIndex(c => new { c.UserId, c.PlaceId });
            entity.Property(c => c.UserId).HasMaxLength(128);
            entity.Property(c => c.Note).HasMaxLength(1000);
        });

        modelBuilder.Entity<UserConsent>(entity =>
        {
            entity.HasKey(c => c.UserId);
            entity.Property(c => c.UserId).HasMaxLength(128);
            entity.Property(c => c.TermsVersion).HasMaxLength(32);
            entity.Property(c => c.PrivacyVersion).HasMaxLength(32);
        });

        modelBuilder.Entity<DailyGameScore>(entity =>
        {
            entity.HasKey(s => s.Id);
            entity.HasIndex(s => new { s.UserId, s.GameDate });
            entity.Property(s => s.UserId).HasMaxLength(128);
        });
    }
}
