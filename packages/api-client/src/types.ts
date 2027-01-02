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

export interface SemanticRelationDto {
  relationType: string;
  relationReasonCs: string;
  relationReasonEn: string;
  slugCs: string;
  slugEn: string;
  nameCs: string;
  nameEn: string;
  nameDe: string | null;
  category: string;
  kind: PlaceKind;
  year: number | null;
  distanceKm: number | null;
}

export interface SemanticFactDto {
  labelCs: string;
  labelEn: string;
  valueCs: string;
  valueEn: string;
  sourceUrl: string | null;
}

export interface PlaceSummaryDto {
  id: string;
  slugCs: string;
  slugEn: string;
  kind: PlaceKind;
  category: string;
  nameCs: string;
  nameEn: string;
  nameDe: string | null;
  summaryCs: string;
  summaryEn: string;
  latitude: number;
  longitude: number;
  elevationM: number | null;
  regionArea: string;
  municipality: string | null;
  yearFounded: number | null;
  yearDissolved: number | null;
  websiteUrl: string | null;
  openingHours: string | null;
  mapyCzUrl: string;
  productsCs: string[];
  productsEn: string[];
  media: MediaAttributionDto;
  distanceKm?: number | null;
}

export interface GalleryPhotoDto {
  imageUrl: string;
  thumbnailUrl: string;
  caption: string;
  author: string;
  license: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface RelatedPersonDto {
  wikidataQid: string;
  nameCs: string;
  nameEn: string;
  relationCs: string;
  relationEn: string;
  descriptionCs: string | null;
  descriptionEn: string | null;
  imageUrl: string | null;
  wikipediaUrl: string | null;
  birthYear: number | null;
  deathYear: number | null;
}

export interface TimelineEventDto {
  yearLabel: string;
  titleCs: string;
  titleEn: string;
  detailCs: string | null;
  detailEn: string | null;
}

export interface PlaceDetailDto extends PlaceSummaryDto {
  subcategory: string | null;
  historyCs: string;
  historyEn: string;
  historicalEra: string | null;
  vanishedReasonCs: string | null;
  vanishedReasonEn: string | null;
  wikidataQid: string | null;
  wikidataUrl: string | null;
  npuId: string | null;
  npuUrl: string | null;
  wikipediaCsUrl: string | null;
  wikipediaEnUrl: string | null;
  osmId: string | null;
  phone: string | null;
  gallery: GalleryPhotoDto[];
  relatedPeople: RelatedPersonDto[];
  timeline: TimelineEventDto[];
  nearbyProducers: PlaceSummaryDto[];
  semanticRelations: SemanticRelationDto[];
  semanticFacts: SemanticFactDto[];
  weather: WeatherForecastDto | null;
}

export interface AtlasGeoJsonProperties {
  slugCs: string;
  slugEn: string;
  nameCs: string;
  nameEn: string;
  nameDe: string | null;
  kind: PlaceKind;
  category: string;
  municipality: string | null;
  year: number | null;
  elevationM: number | null;
  hasImage: boolean;
  hasWikidata: boolean;
  hasNpu: boolean;
}

export interface AtlasGeoJsonFeature {
  type: "Feature";
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
  properties: AtlasGeoJsonProperties;
}

export interface AtlasGeoJsonCollection {
  type: "FeatureCollection";
  totalCount: number;
  features: AtlasGeoJsonFeature[];
}

export interface AtlasSearchHit {
  slugCs: string;
  slugEn: string;
  nameCs: string;
  nameEn: string;
  nameDe: string | null;
  kind: PlaceKind;
  category: string;
  municipality: string | null;
  year: number | null;
  latitude: number;
  longitude: number;
  wikidataQid: string | null;
  npuId: string | null;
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
  vanishedVillagesCount: number;
  monumentsCount: number;
  wikidataEntitiesCount: number;
  osmProducersCount: number;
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
