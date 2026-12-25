import type {
  Barangay,
  BarangayDetail,
  BarangayEventCount,
  BarangayQueryParams,
  CommunityEvent,
  CreateEventPayload,
  EventQueryParams,
  AdminEventQueryParams,
  AdminSessionPayload,
  AdminSessionResponse,
} from "@bettercabanatuan/shared";

export type {
  Barangay,
  BarangayDetail,
  BarangayEventCount,
  BarangayQueryParams,
  CommunityEvent,
  CreateEventPayload,
  EventQueryParams,
  AdminEventQueryParams,
  AdminSessionPayload,
  AdminSessionResponse,
};

export interface CategoryStyle {
  label: string;
  dotClass: string;
}

export interface OrganizerBadgeStyle {
  label: string;
  verified: boolean;
}

export interface DayHeading {
  primary: string;
  secondary: string;
}

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return process.env.API_BASE_URL || "http://localhost:4000/api";
  }
  return import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";
}

export const CATEGORY_META: Record<string, CategoryStyle> = {
  HEALTH_SERVICES: {
    label: "Health and services",
    dotClass: "bg-chart-1",
  },
  SK_SPORTS: {
    label: "SK and sports",
    dotClass: "bg-chart-2",
  },
  FIESTA_CULTURE: {
    label: "Fiestas and culture",
    dotClass: "bg-chart-3",
  },
  LIVELIHOOD_CIVIC: {
    label: "Livelihood and civic",
    dotClass: "bg-chart-4",
  },
  ADVISORY: {
    label: "Public advisories",
    dotClass: "bg-chart-5",
  },
};

export const ORGANIZER_BADGE: Record<string, OrganizerBadgeStyle> = {
  CITY_LGU: {
    label: "City LGU",
    verified: true,
  },
  BARANGAY_LGU: {
    label: "Barangay Council",
    verified: true,
  },
  SK_COUNCIL: {
    label: "SK Council",
    verified: true,
  },
  COMMUNITY: {
    label: "Community group",
    verified: false,
  },
};

function parseApiError(body: string, status: number): string {
  try {
    const parsed = JSON.parse(body) as { message?: string | string[] };
    if (Array.isArray(parsed.message)) return parsed.message.join(", ");
    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Keep the raw body when the API did not return JSON.
  }
  return body || `Request failed (${status})`;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const message = parseApiError(body, res.status);
    if (typeof window === "undefined") {
      throw new Response(message, { status: res.status });
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export function getBarangays(params?: BarangayQueryParams): Promise<Barangay[]> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.urban) qs.set("urban", params.urban);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<Barangay[]>(`/barangays${suffix}`);
}

export function getBarangayBySlug(slug: string): Promise<BarangayDetail> {
  return apiFetch<BarangayDetail>(`/barangays/${encodeURIComponent(slug)}`);
}

export function getEvents(params?: EventQueryParams): Promise<CommunityEvent[]> {
  const qs = new URLSearchParams();
  if (params?.barangay) qs.set("barangay", params.barangay);
  if (params?.category) qs.set("category", params.category);
  if (params?.search) qs.set("search", params.search);
  if (params?.when) qs.set("when", params.when);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<CommunityEvent[]>(`/events${suffix}`);
}

export function getEventBySlug(slug: string): Promise<CommunityEvent> {
  return apiFetch<CommunityEvent>(`/events/${encodeURIComponent(slug)}`);
}

export function createEvent(payload: CreateEventPayload): Promise<CommunityEvent> {
  return apiFetch<CommunityEvent>("/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface PublicConfig {
  turnstileSiteKey: string | null;
}

export function getPublicConfig(): Promise<PublicConfig> {
  return apiFetch<PublicConfig>("/config");
}

function adminHeaders(secret: string): HeadersInit {
  return { Authorization: `Bearer ${secret}` };
}

export function unlockAdmin(payload: AdminSessionPayload): Promise<AdminSessionResponse> {
  return apiFetch<AdminSessionResponse>("/admin/session", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function checkAdminSession(secret: string): Promise<AdminSessionResponse> {
  return apiFetch<AdminSessionResponse>("/admin/session", {
    headers: adminHeaders(secret),
  });
}

export function getAdminEvents(
  secret: string,
  params?: AdminEventQueryParams
): Promise<CommunityEvent[]> {
  const qs = new URLSearchParams();
  if (params?.status) qs.set("status", params.status);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<CommunityEvent[]>(`/admin/events${suffix}`, {
    headers: adminHeaders(secret),
  });
}

export function approveAdminEvent(
  secret: string,
  id: number
): Promise<CommunityEvent> {
  return apiFetch<CommunityEvent>(`/admin/events/${id}/approve`, {
    method: "POST",
    headers: adminHeaders(secret),
  });
}

export function rejectAdminEvent(
  secret: string,
  id: number
): Promise<CommunityEvent> {
  return apiFetch<CommunityEvent>(`/admin/events/${id}/reject`, {
    method: "POST",
    headers: adminHeaders(secret),
  });
}

export function deleteAdminEvent(
  secret: string,
  id: number
): Promise<{ ok: true; id: number }> {
  return apiFetch<{ ok: true; id: number }>(`/admin/events/${id}`, {
    method: "DELETE",
    headers: adminHeaders(secret),
  });
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function formatDayHeading(iso: string): DayHeading {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  const formatted = new Intl.DateTimeFormat("en-PH", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(d);

  if (sameDay(d, now)) return { primary: "Today", secondary: formatted };
  if (sameDay(d, tomorrow)) return { primary: "Tomorrow", secondary: formatted };
  return {
    primary: new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
    }).format(d),
    secondary: new Intl.DateTimeFormat("en-PH", { weekday: "long" }).format(d),
  };
}
