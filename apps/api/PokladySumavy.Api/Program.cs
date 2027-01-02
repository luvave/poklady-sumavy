using System.Threading.RateLimiting;
using FluentValidation;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Features.Game;
using PokladySumavy.Api.Features.Passport;
using PokladySumavy.Api.Infrastructure.Caching;
using PokladySumavy.Api.Infrastructure.External;
using PokladySumavy.Api.Infrastructure.Persistence;
using PokladySumavy.Api.Infrastructure.Sync;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<AuthOptions>(builder.Configuration.GetSection(AuthOptions.SectionName));
builder.Services.Configure<CorsOptions>(builder.Configuration.GetSection(CorsOptions.SectionName));
builder.Services.Configure<AtlasOptions>(builder.Configuration.GetSection(AtlasOptions.SectionName));
builder.Services.Configure<SyncOptions>(builder.Configuration.GetSection(SyncOptions.SectionName));

builder.Services.AddSingleton<ISumavaDataSource, SnapshotKnowledgeGraphSource>();
builder.Services.AddSingleton<ISumavaDataSource, ProducerWebsiteEnrichmentSource>();
builder.Services.AddSingleton<SumavaSyncOrchestrator>();
builder.Services.AddHostedService<MidnightKnowledgeGraphSyncService>();

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddOpenApi();
builder.Services.AddHybridCache();
builder.Services.AddSingleton<IAppCache, HybridAppCache>();

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("writes", httpContext =>
    {
        var partitionKey = httpContext.User.GetUserId()
            ?? httpContext.Connection.RemoteIpAddress?.ToString()
            ?? "anonymous";
        return RateLimitPartition.GetFixedWindowLimiter(partitionKey, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 30,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
        });
    });
});

builder.Services.AddHttpClient<IWeatherClient, OpenMeteoWeatherClient>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(5);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("PokladySumavy/1.0 (+https://pokladysumavy.cz)");
});

builder.Services.AddScoped<IValidator<SubmitGuessRequest>, SubmitGuessValidator>();
builder.Services.AddScoped<IValidator<CreateCheckInRequest>, CreateCheckInValidator>();
builder.Services.AddScoped<IValidator<RecordConsentRequest>, RecordConsentValidator>();

var defaultConnection = builder.Configuration.GetConnectionString("DefaultConnection");
var rawConnectionString = !string.IsNullOrWhiteSpace(defaultConnection)
    ? defaultConnection
    : builder.Configuration["DATABASE_URL"];

if (!string.IsNullOrWhiteSpace(rawConnectionString))
{
    var normalizedConnectionString = NormalizePostgresConnectionString(rawConnectionString);
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseNpgsql(normalizedConnectionString, npgsql => npgsql.UseNetTopologySuite()));
}
else if (builder.Environment.IsDevelopment())
{
    var inMemoryName = builder.Configuration["InMemoryDatabaseName"] ?? "PokladySumavyDev";
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseInMemoryDatabase(inMemoryName));
}
else
{
    throw new InvalidOperationException(
        "ConnectionStrings:DefaultConnection (or DATABASE_URL) must be configured outside Development.");
}

var authConfig = builder.Configuration.GetSection(AuthOptions.SectionName).Get<AuthOptions>() ?? new AuthOptions();
var clerkIssuer = !string.IsNullOrWhiteSpace(builder.Configuration["CLERK_ISSUER"])
    ? builder.Configuration["CLERK_ISSUER"]
    : authConfig.ClerkIssuer;

var useDevHeaderAuth = builder.Environment.IsDevelopment() && authConfig.AllowDevelopmentHeaderAuth;
const string DevOrJwtScheme = "DevOrJwt";
var defaultScheme = useDevHeaderAuth
    ? DevOrJwtScheme
    : JwtBearerDefaults.AuthenticationScheme;

var authBuilder = builder.Services.AddAuthentication(defaultScheme)
    .AddJwtBearer(options =>
    {
        if (!string.IsNullOrWhiteSpace(clerkIssuer))
        {
            options.Authority = clerkIssuer;
            options.TokenValidationParameters.ValidIssuer = clerkIssuer;
            options.TokenValidationParameters.ValidateAudience = false;
        }
    });

if (useDevHeaderAuth)
{
    authBuilder.AddPolicyScheme(DevOrJwtScheme, DevOrJwtScheme, options =>
    {
        options.ForwardDefaultSelector = context =>
            context.Request.Headers.ContainsKey("X-Dev-User-Id")
                ? DevHeaderAuthenticationHandler.SchemeName
                : JwtBearerDefaults.AuthenticationScheme;
    });
    authBuilder.AddScheme<AuthenticationSchemeOptions, DevHeaderAuthenticationHandler>(
        DevHeaderAuthenticationHandler.SchemeName,
        _ => { });
}

builder.Services.AddAuthorization();
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
});

var corsConfig = builder.Configuration.GetSection(CorsOptions.SectionName).Get<CorsOptions>() ?? new CorsOptions();
var corsEnvOverride = builder.Configuration["CORS_ALLOWED_ORIGINS"];
var allowedOriginsRaw = !string.IsNullOrWhiteSpace(corsEnvOverride)
    ? corsEnvOverride
    : !string.IsNullOrWhiteSpace(corsConfig.AllowedOrigins)
        ? corsConfig.AllowedOrigins
        : "http://localhost:3000";

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        var origins = allowedOriginsRaw
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (origins.Length > 0)
        {
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
        }
    });
});

var app = builder.Build();

app.UseExceptionHandler();
app.UseResponseCompression();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapEndpoints(typeof(Program).Assembly);

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.EnsureCreatedAsync();
    await KnowledgeGraphLoader.SeedAllAsync(db, app.Environment.ContentRootPath);
}

await app.RunAsync();

static string NormalizePostgresConnectionString(string raw)
{
    if (!raw.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
        !raw.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
    {
        return raw;
    }

    var uri = new Uri(raw);
    var userInfo = uri.UserInfo.Split(':', 2);
    var csb = new NpgsqlConnectionStringBuilder
    {
        Host = uri.Host,
        Port = uri.Port > 0 ? uri.Port : 5432,
        Database = uri.AbsolutePath.TrimStart('/'),
        Username = userInfo.Length > 0 ? Uri.UnescapeDataString(userInfo[0]) : string.Empty,
        Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty,
        SslMode = SslMode.Require,
    };

    var query = Microsoft.AspNetCore.WebUtilities.QueryHelpers.ParseQuery(uri.Query);
    if (query.TryGetValue("sslmode", out var sslMode) &&
        Enum.TryParse<SslMode>(sslMode.ToString(), ignoreCase: true, out var parsedSsl))
    {
        csb.SslMode = parsedSsl;
    }

    return csb.ConnectionString;
}

public partial class Program;
