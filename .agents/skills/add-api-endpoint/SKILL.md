---
name: add-api-endpoint
description: Scaffold a new .NET 11 Vertical Slice endpoint in apps/api with FluentValidation, RFC 7807 ProblemDetails, xUnit integration test, and regenerated TypeScript client in packages/api-client. Trigger when adding or changing any backend API route.
---

# Add .NET 11 API Endpoint (Vertical Slice)

## Rules

1. Every feature lives under `apps/api/PokladySumavy.Api/Features/<FeatureName>/<ActionName>/` with separate files following SRP:
   - `Contracts.cs` (Request/Response immutable records in English)
   - `Validator.cs` (FluentValidation `AbstractValidator<Request>`)
   - `Handler.cs` (Pure business logic depending only on abstractions: `AppDbContext`, `IAppCache`, `IWeatherClient`, etc.)
   - `Endpoint.cs` (`IEndpoint` registration with OpenAPI metadata `.WithName(...)`, `.WithTags(...)`, `.Produces<T>()`, `.ProducesProblem(...)`)
2. Use `[Authorize]` / `.RequireAuthorization()` for all user-scoped routes (`/api/v1/me/*`).
3. Never return raw exceptions — rely on global RFC 7807 `ProblemDetails` middleware.
4. Add an xUnit test in `apps/api/PokladySumavy.Tests/Features/<FeatureName>/`.
5. Run `pnpm dotnet:format:check`, `pnpm dotnet:test`, and `pnpm gen:api` to sync `packages/api-client`.
