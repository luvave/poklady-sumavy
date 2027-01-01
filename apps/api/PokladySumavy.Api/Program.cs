using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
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

builder.Services.AddHttpClient<IWeatherClient, OpenMeteoWeatherClient>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(5);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("PokladySumavy/1.0 (+https://pokladysumavy.cz)");
});

builder.Services.AddScoped<IValidator<SubmitGuessRequest>, SubmitGuessValidator>();
builder.Services.AddScoped<IValidator<CreateCheckInRequest>, CreateCheckInValidator>();
builder.Services.AddScoped<IValidator<RecordConsentRequest>, RecordConsentValidator>();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (!string.IsNullOrWhiteSpace(connectionString))
{
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite()));
}
else
{
    var inMemoryName = builder.Configuration["InMemoryDatabaseName"] ?? "PokladySumavyDev";
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseInMemoryDatabase(inMemoryName));
}

var authConfig = builder.Configuration.GetSection(AuthOptions.SectionName).Get<AuthOptions>() ?? new AuthOptions();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        if (!string.IsNullOrWhiteSpace(authConfig.ClerkIssuer))
        {
            options.Authority = authConfig.ClerkIssuer;
            options.TokenValidationParameters.ValidIssuer = authConfig.ClerkIssuer;
            options.TokenValidationParameters.ValidateAudience = false;
        }
    });
builder.Services.AddAuthorization();

var corsConfig = builder.Configuration.GetSection(CorsOptions.SectionName).Get<CorsOptions>() ?? new CorsOptions();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        var origins = corsConfig.GetOrigins();
        if (origins.Length > 0)
        {
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
        }
    });
});

var app = builder.Build();

app.UseExceptionHandler();
app.UseCors();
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
