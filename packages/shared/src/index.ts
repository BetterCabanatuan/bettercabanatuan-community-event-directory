export const EVENT_CATEGORY_VALUES = [
  "HEALTH_SERVICES",
  "SK_SPORTS",
  "FIESTA_CULTURE",
  "LIVELIHOOD_CIVIC",
  "ADVISORY",
] as const;

export const ORGANIZER_TYPE_VALUES = [
  "CITY_LGU",
  "BARANGAY_LGU",
  "SK_COUNCIL",
  "COMMUNITY",
] as const;

export const EVENT_STATUS_VALUES = [
  "PENDING",
  "PUBLISHED",
  "REJECTED",
] as const;

export type EventStatus = (typeof EVENT_STATUS_VALUES)[number];

export interface BarangayEventCount {
  events: number;
}

export interface Barangay {
  id: number;
  slug: string;
  name: string;
  isPoblacion: boolean;
  imageUrl: string | null;
  remoteImageUrl: string | null;
  wikimediaFile: string | null;
  imageSourceUrl: string | null;
  imageAttribution: string | null;
  imageLicense: string | null;
  _count?: BarangayEventCount;
}

export interface CommunityEvent {
  id: number;
  slug: string;
  title: string;
  description: string;
  category: string;
  organizerName: string;
  organizerType: string;
  venue: string;
  startAt: string;
  endAt: string | null;
  isFree: boolean;
  posterUrl: string | null;
  sourceUrl: string | null;
  mapsQuery: string | null;
  isCityWide: boolean;
  status: string;
  barangayId: number | null;
  barangay: Barangay | null;
}

export interface BarangayDetail extends Barangay {
  events: CommunityEvent[];
  cityWideEvents: CommunityEvent[];
}

export interface BarangayQueryParams {
  search?: string;
  urban?: string;
}

export interface EventQueryParams {
  barangay?: string;
  category?: string;
  search?: string;
  when?: string;
}

export interface CreateEventPayload {
  title: string;
  description: string;
  category: string;
  organizerName: string;
  organizerType?: string;
  barangaySlug?: string;
  venue: string;
  startAt: string;
  endAt?: string;
  isFree?: boolean;
  isCityWide?: boolean;
  posterUrl?: string;
  sourceUrl?: string;
  mapsQuery?: string;
  turnstileToken?: string;
}

export interface AdminEventQueryParams {
  status?: EventStatus | "all";
}

export interface AdminSessionPayload {
  secret: string;
}

export interface AdminSessionResponse {
  ok: true;
}
