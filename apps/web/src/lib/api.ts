import { createApiClient, type PokladyApiClient } from "@poklady/api-client";

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return (
      process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5110"
    );
  }
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5110";
}

export function getServerApiClient(): PokladyApiClient {
  return createApiClient({ baseUrl: getApiBaseUrl() });
}

export function createBrowserApiClient(getToken?: () => Promise<string | null>): PokladyApiClient {
  return createApiClient({
    baseUrl: getApiBaseUrl(),
    getToken,
  });
}
