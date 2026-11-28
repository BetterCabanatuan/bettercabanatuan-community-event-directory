import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Barangay,
  type BarangayDetail,
  type BarangayQueryParams,
  type CommunityEvent,
  createEvent,
  type CreateEventPayload,
  type EventQueryParams,
  getBarangayBySlug,
  getBarangays,
  getEventBySlug,
  getEvents,
} from "./api";

export const barangayKeys = {
  all: ["barangays"] as const,
  list: (params?: BarangayQueryParams) => ["barangays", "list", params ?? {}] as const,
  detail: (slug: string) => ["barangays", "detail", slug] as const,
};

export const eventKeys = {
  all: ["events"] as const,
  list: (params?: EventQueryParams) => ["events", "list", params ?? {}] as const,
  detail: (slug: string) => ["events", "detail", slug] as const,
};

export interface UseBarangaysQueryOptions {
  params?: BarangayQueryParams;
  initialData?: Barangay[];
}

export function useBarangaysQuery({
  params,
  initialData,
}: UseBarangaysQueryOptions = {}) {
  return useQuery({
    queryKey: barangayKeys.list(params),
    queryFn: () => getBarangays(params),
    initialData,
  });
}

export interface UseBarangayQueryOptions {
  slug: string;
  initialData?: BarangayDetail;
}

export function useBarangayQuery({
  slug,
  initialData,
}: UseBarangayQueryOptions) {
  return useQuery({
    queryKey: barangayKeys.detail(slug),
    queryFn: () => getBarangayBySlug(slug),
    initialData,
  });
}

export interface UseEventsQueryOptions {
  params?: EventQueryParams;
  initialData?: CommunityEvent[];
}

export function useEventsQuery({
  params,
  initialData,
}: UseEventsQueryOptions = {}) {
  return useQuery({
    queryKey: eventKeys.list(params),
    queryFn: () => getEvents(params),
    initialData,
  });
}

export interface UseEventQueryOptions {
  slug: string;
  initialData?: CommunityEvent;
}

export function useEventQuery({ slug, initialData }: UseEventQueryOptions) {
  return useQuery({
    queryKey: eventKeys.detail(slug),
    queryFn: () => getEventBySlug(slug),
    initialData,
  });
}

export function useCreateEventMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateEventPayload) => createEvent(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
      void queryClient.invalidateQueries({ queryKey: barangayKeys.all });
    },
  });
}
