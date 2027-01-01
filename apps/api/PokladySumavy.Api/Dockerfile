FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY Directory.Build.props ./
COPY PokladySumavy.Api/PokladySumavy.Api.csproj ./PokladySumavy.Api/
RUN dotnet restore ./PokladySumavy.Api/PokladySumavy.Api.csproj

COPY PokladySumavy.Api/ ./PokladySumavy.Api/
RUN dotnet publish ./PokladySumavy.Api/PokladySumavy.Api.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 8080

COPY --from=build /app/publish ./

USER app
ENTRYPOINT ["dotnet", "PokladySumavy.Api.dll"]
