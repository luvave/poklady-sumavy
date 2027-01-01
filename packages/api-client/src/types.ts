export interface MediaAttributionDto {
  imageUrl: string;
  author: string;
  license: string;
  sourceUrl: string;
}

export interface WeatherForecastDto {
  temperatureC: number;
  windSpeedKmh: number;
  weatherCode: number;
  attribution: string;
  attributionUrl: string;
}

export type PlaceKind = "attraction" | "farm" | "craft";

export interface PlaceSummaryDto {
  id: string;
  slugCs: string;
  slugEn: string;
  kind: PlaceKind;
  category: string;
  nameCs: string;
  nameEn: string;
  summaryCs: string;
  summaryEn: string;
  latitude: number;
  longitude: number;
  elevationM: number | null;
  regionArea: string;
  websiteUrl: string | null;
  mapyCzUrl: string;
  productsCs: string[];
  productsEn: string[];
  media: MediaAttributionDto;
  distanceKm?: number | null;
}

export interface PlaceDetailDto extends PlaceSummaryDto {
  historyCs: string;
  historyEn: string;
  historicalEra: string | null;
  yearFounded: number | null;
  wikidataQid: string | null;
  wikidataUrl: string | null;
  osmId: string | null;
  openingHours: string | null;
  nearbyProducers: PlaceSummaryDto[];
  weather: WeatherForecastDto | null;
}

export interface ListPlacesResponse {
  items: PlaceSummaryDto[];
  totalCount: number;
}

export interface CategoryDto {
  key: string;
  slugCs: string;
  slugEn: string;
  nameCs: string;
  nameEn: string;
  descriptionCs: string;
  descriptionEn: string;
  placeCount: number;
}

export interface DailyRoundDto {
  roundNumber: number;
  placeId: string;
  hintCs: string;
  hintEn: string;
  category: string;
  media: MediaAttributionDto;
}

export interface DailyGameResponse {
  gameDate: string;
  maxScore: number;
  rounds: DailyRoundDto[];
}

export interface SubmitGuessRequest {
  placeId: string;
  guessedLatitude: number;
  guessedLongitude: number;
}

export interface SubmitGuessResponse {
  placeId: string;
  nameCs: string;
  nameEn: string;
  slugCs: string;
  slugEn: string;
  actualLatitude: number;
  actualLongitude: number;
  distanceKm: number;
  score: number;
  mapyCzUrl: string;
}

export interface ChallengeProgressDto {
  key: string;
  nameCs: string;
  nameEn: string;
  completedCount: number;
  targetCount: number;
}

export interface CheckInDto {
  id: string;
  placeId: string;
  placeNameCs: string;
  placeNameEn: string;
  visitedOn: string;
  note: string | null;
}

export interface ConsentDto {
  termsVersion: string;
  privacyVersion: string;
  analyticsAccepted: boolean;
  consentedAt: string;
}

export interface PassportResponse {
  userId: string;
  favorites: PlaceSummaryDto[];
  checkIns: CheckInDto[];
  challenges: ChallengeProgressDto[];
  consent: ConsentDto | null;
}

export interface CreateCheckInRequest {
  placeId: string;
  visitedOn?: string;
  note?: string;
}

export interface RecordConsentRequest {
  termsVersion: string;
  privacyVersion: string;
  analyticsAccepted: boolean;
}

export interface StatsResponse {
  totalPlaces: number;
  attractionsCount: number;
  farmsAndCraftsCount: number;
  gameCandidatesCount: number;
  runtime: string;
  databaseProvider: string;
  generatedAtUtc: string;
}

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
}
