using PokladySumavy.Api.Common;
using PokladySumavy.Api.Features.Places.GetPlaceBySlug;
using PokladySumavy.Api.Infrastructure.Persistence;
using PokladySumavy.Api.Infrastructure.Sync;
using Xunit;

namespace PokladySumavy.Tests;

public sealed class SyncAndLocalizationTests
{
    [Fact]
    public void ComputeDelayUntilNextRun_SchedulesSameDayWhenBeforeTarget()
    {
        var now = new DateTimeOffset(2027, 1, 2, 20, 30, 0, TimeSpan.Zero);
        var delay = MidnightKnowledgeGraphSyncService.ComputeDelayUntilNextRun(now, 23, 0);
        Assert.Equal(TimeSpan.FromHours(2.5), delay);
    }

    [Fact]
    public void ComputeDelayUntilNextRun_SchedulesNextDayWhenAfterTarget()
    {
        var now = new DateTimeOffset(2027, 1, 2, 23, 15, 0, TimeSpan.Zero);
        var delay = MidnightKnowledgeGraphSyncService.ComputeDelayUntilNextRun(now, 23, 0);
        Assert.Equal(TimeSpan.FromHours(23.75), delay);
    }

    [Theory]
    [InlineData("butcher", "bakeries", "řeznictví", "butcher")]
    [InlineData("bakery", "bakeries", "pekárna", "bakery")]
    [InlineData("brewery", "crafts", "minipivovar", "microbrewery")]
    [InlineData("cheese", "farms", "sýrárna", "cheese shop")]
    public void LocalizeOsmSubcategory_ReturnsCleanCzechAndEnglish(
        string raw,
        string fallbackCategory,
        string expectedCs,
        string expectedEn)
    {
        var (cs, en) = KnowledgeGraphLoader.LocalizeOsmSubcategory(raw, fallbackCategory);
        Assert.Equal(expectedCs, cs);
        Assert.Equal(expectedEn, en);
    }

    [Fact]
    public void NormalizePhotoKey_DeduplicatesWikimediaUrlVariants()
    {
        var a = GetPlaceBySlugEndpoint.NormalizePhotoKey(
            "https://commons.wikimedia.org/wiki/Special:FilePath/Hrad%20Kasperk.jpg?width=960");
        var b = GetPlaceBySlugEndpoint.NormalizePhotoKey(
            "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Hrad_Kasperk.jpg/800px-Hrad_Kasperk.jpg");
        var c = GetPlaceBySlugEndpoint.NormalizePhotoKey(
            "https://upload.wikimedia.org/wikipedia/commons/a/ab/Hrad_Kasperk.jpg");

        Assert.Equal("hrad_kasperk.jpg", a);
        Assert.Equal(a, b);
        Assert.Equal(a, c);
    }

    [Fact]
    public void AtlasOptions_HasSensibleConfigurationDefaults()
    {
        var opts = new AtlasOptions();
        Assert.True(opts.MaxGalleryPhotos >= 6);
        Assert.True(opts.MinTimelineEvents >= 2);
        Assert.True(opts.NearbyProducerRadiusKm > 0);
    }
}
