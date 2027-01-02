using PokladySumavy.Api.Common;

namespace PokladySumavy.Api.Features.Health;

public sealed record HealthResponse(string Status, string Runtime, DateTimeOffset TimestampUtc);

public sealed class GetHealthEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/healthz", () =>
            Results.Ok(new HealthResponse(
                Status: "ok",
                Runtime: System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
                TimestampUtc: DateTimeOffset.UtcNow)))
            .WithName("GetHealth")
            .WithTags("Health")
            .Produces<HealthResponse>(StatusCodes.Status200OK);
    }
}
