using System.Threading.RateLimiting;
using FluentValidation;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using PokladySumavy.Api.Common;
using PokladySumavy.Api.Features.Game;
using PokladySumavy.Api.Features.Passport;
using PokladySumavy.Api.Infrastructure.Caching;
using PokladySumavy.Api.Infrastructure.External;
using PokladySumavy.Api.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<AuthOptions>(builder.Configuration.GetSection(AuthOptions.SectionName));
builder.Services.Configure<CorsOptions>(builder.Configuration.GetSection(CorsOptions.SectionName));

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddOpenApi();
builder.Services.AddHybridCache();
builder.Services.AddSingleton<IAppCache, HybridAppCache>();

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("writes", limiter =>
    {
        limiter.PermitLimit = 30;
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.QueueLimit = 0;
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

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration["DATABASE_URL"];

if (!string.IsNullOrWhiteSpace(connectionString))
{
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite()));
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
var clerkIssuer = !string.IsNullOrWhiteSpace(authConfig.ClerkIssuer)
    ? authConfig.ClerkIssuer
    : builder.Configuration["CLERK_ISSUER"];

var useDevHeaderAuth = builder.Environment.IsDevelopment() && authConfig.AllowDevelopmentHeaderAuth;
var defaultScheme = useDevHeaderAuth
    ? DevHeaderAuthenticationHandler.SchemeName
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
    authBuilder.AddScheme<AuthenticationSchemeOptions, DevHeaderAuthenticationHandler>(
        DevHeaderAuthenticationHandler.SchemeName,
        _ => { });
}

builder.Services.AddAuthorization();

var corsConfig = builder.Configuration.GetSection(CorsOptions.SectionName).Get<CorsOptions>() ?? new CorsOptions();
var allowedOriginsRaw = !string.IsNullOrWhiteSpace(corsConfig.AllowedOrigins)
    ? corsConfig.AllowedOrigins
    : builder.Configuration["CORS_ALLOWED_ORIGINS"] ?? "http://localhost:3000";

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
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapEndpoints(typeof(Program).Assembly);

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.EnsureCreatedAsync();
    if (!await db.Places.AnyAsync())
    {
        db.Places.AddRange(SumavaSeedData.GetSeedPlaces());
        await db.SaveChangesAsync();
    }
}

await app.RunAsync();

public partial class Program;
