import type {
  AtlasGeoJsonCollection,
  AtlasSearchHit,
  CategoryDto,
  CheckInDto,
  ConsentDto,
  CreateCheckInRequest,
  DailyGameResponse,
  ListPlacesResponse,
  PassportResponse,
  PlaceDetailDto,
  ProblemDetails,
  RecordConsentRequest,
  StatsResponse,
  SubmitGuessRequest,
  SubmitGuessResponse,
} from "./types";

export class ApiError extends Error {
  public readonly status: number;
  public readonly problem?: ProblemDetails;

  constructor(message: string, status: number, problem?: ProblemDetails) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  getToken?: () => Promise<string | null>;
}

export interface ListPlacesParams {
  kind?: string;
  category?: string;
  q?: string;
  nearLat?: number;
  nearLon?: number;
  radiusKm?: number;
  limit?: number;
  offset?: number;
  hasImage?: boolean;
}

export function createApiClient(config: ApiClientConfig) {
  const normalizedBase = config.baseUrl.replace(/\/+$/, "");

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers);
    headers.set("Accept", "application/json");
    if (init?.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (config.getToken) {
      const token = await config.getToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    const response = await fetch(`${normalizedBase}${path}`, {
      ...init,
      headers,
    });

    if (!response.ok) {
      let problem: ProblemDetails | undefined;
      try {
        problem = (await response.json()) as ProblemDetails;
      } catch {
        problem = undefined;
      }
      throw new ApiError(
        problem?.detail ?? problem?.title ?? `Request failed with status ${response.status}`,
        response.status,
        problem,
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  async function requestEmpty(path: string, init?: RequestInit): Promise<void> {
    await request<unknown>(path, init);
  }

  return {
    getAtlasGeoJson(params?: {
      category?: string;
      kind?: string;
    }): Promise<AtlasGeoJsonCollection> {
      const search = new URLSearchParams();
      if (params?.category) search.set("category", params.category);
      if (params?.kind) search.set("kind", params.kind);
      const qs = search.toString();
      return request<AtlasGeoJsonCollection>(`/api/v1/atlas/geojson${qs ? `?${qs}` : ""}`);
    },

    searchAtlas(params?: {
      q?: string;
      category?: string;
      limit?: number;
    }): Promise<AtlasSearchHit[]> {
      const search = new URLSearchParams();
      if (params?.q) search.set("q", params.q);
      if (params?.category) search.set("category", params.category);
      if (params?.limit !== undefined) search.set("limit", String(params.limit));
      const qs = search.toString();
      return request<AtlasSearchHit[]>(`/api/v1/atlas/search${qs ? `?${qs}` : ""}`);
    },

    listPlaces(params?: ListPlacesParams): Promise<ListPlacesResponse> {
      const search = new URLSearchParams();
      if (params?.kind) search.set("kind", params.kind);
      if (params?.category) search.set("category", params.category);
      if (params?.q) search.set("q", params.q);
      if (params?.nearLat !== undefined) search.set("nearLat", String(params.nearLat));
      if (params?.nearLon !== undefined) search.set("nearLon", String(params.nearLon));
      if (params?.radiusKm !== undefined) search.set("radiusKm", String(params.radiusKm));
      if (params?.limit !== undefined) search.set("limit", String(params.limit));
      if (params?.offset !== undefined) search.set("offset", String(params.offset));
      if (params?.hasImage !== undefined) search.set("hasImage", String(params.hasImage));
      const qs = search.toString();
      return request<ListPlacesResponse>(`/api/v1/places${qs ? `?${qs}` : ""}`);
    },

    getPlaceBySlug(slug: string): Promise<PlaceDetailDto> {
      return request<PlaceDetailDto>(`/api/v1/places/${encodeURIComponent(slug)}`);
    },

    listCategories(): Promise<CategoryDto[]> {
      return request<CategoryDto[]>("/api/v1/categories");
    },

    getStats(): Promise<StatsResponse> {
      return request<StatsResponse>("/api/v1/stats");
    },

    getDailyGame(): Promise<DailyGameResponse> {
      return request<DailyGameResponse>("/api/v1/game/daily");
    },

    submitDailyGuess(payload: SubmitGuessRequest): Promise<SubmitGuessResponse> {
      return request<SubmitGuessResponse>("/api/v1/game/daily/guess", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    getPassport(): Promise<PassportResponse> {
      return request<PassportResponse>("/api/v1/me/passport");
    },

    addFavorite(placeId: string): Promise<void> {
      return requestEmpty(`/api/v1/me/favorites/${encodeURIComponent(placeId)}`, {
        method: "POST",
      });
    },

    removeFavorite(placeId: string): Promise<void> {
      return requestEmpty(`/api/v1/me/favorites/${encodeURIComponent(placeId)}`, {
        method: "DELETE",
      });
    },

    createCheckIn(payload: CreateCheckInRequest): Promise<CheckInDto> {
      return request<CheckInDto>("/api/v1/me/checkins", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    recordConsent(payload: RecordConsentRequest): Promise<ConsentDto> {
      return request<ConsentDto>("/api/v1/me/consent", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    exportUserData(): Promise<Record<string, unknown>> {
      return request<Record<string, unknown>>("/api/v1/me/export");
    },

    deleteAccountData(): Promise<void> {
      return requestEmpty("/api/v1/me/account", {
        method: "DELETE",
      });
    },
  };
}

export type PokladyApiClient = ReturnType<typeof createApiClient>;
