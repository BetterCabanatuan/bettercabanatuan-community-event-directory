import {
  type CreateEventPayload,
  EVENT_CATEGORY_VALUES,
  ORGANIZER_TYPE_VALUES,
} from "@bettercabanatuan/shared";
import { z } from "zod";

export { EVENT_CATEGORY_VALUES, ORGANIZER_TYPE_VALUES };

export interface CreateEventFormValues {
  title: string;
  barangaySlug: string;
  category: (typeof EVENT_CATEGORY_VALUES)[number];
  date: string;
  time: string;
  venue: string;
  organizerName: string;
  organizerType: (typeof ORGANIZER_TYPE_VALUES)[number];
  description: string;
  posterUrl: string;
  sourceUrl: string;
  isCityWide: boolean;
}

const optionalUrl = z
  .string()
  .trim()
  .refine((val) => val === "" || /^https?:\/\/.+/i.test(val), {
    message: "Must be a valid http:// or https:// URL",
  });

export const createEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Event title must be at least 3 characters")
    .max(140, "Event title must be 140 characters or fewer"),
  barangaySlug: z.string().min(1, "Please choose a barangay or City-Wide"),
  category: z.enum(EVENT_CATEGORY_VALUES, {
    error: "Please select a valid category",
  }),
  date: z.string().min(1, "Please pick an event date"),
  time: z.string().min(1, "Please pick a start time"),
  venue: z
    .string()
    .trim()
    .min(3, "Venue or landmark must be at least 3 characters")
    .max(180, "Venue must be 180 characters or fewer"),
  organizerName: z
    .string()
    .trim()
    .min(2, "Organizer name must be at least 2 characters")
    .max(120, "Organizer name must be 120 characters or fewer"),
  organizerType: z.enum(ORGANIZER_TYPE_VALUES),
  description: z
    .string()
    .trim()
    .min(10, "Please include at least 10 characters of details or requirements")
    .max(3000, "Description must be 3,000 characters or fewer"),
  posterUrl: optionalUrl,
  sourceUrl: optionalUrl,
  isCityWide: z.boolean(),
}) satisfies z.ZodType<CreateEventFormValues, CreateEventFormValues>;

export function toCreateEventPayload(
  values: CreateEventFormValues
): CreateEventPayload {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    category: values.category,
    organizerName: values.organizerName.trim(),
    organizerType: values.organizerType,
    barangaySlug: values.barangaySlug || undefined,
    venue: values.venue.trim(),
    startAt: new Date(`${values.date}T${values.time}:00`).toISOString(),
    isFree: true,
    isCityWide: values.isCityWide || values.barangaySlug === "city-wide",
    posterUrl: values.posterUrl.trim() || undefined,
    sourceUrl: values.sourceUrl.trim() || undefined,
  };
}

export function withTurnstileToken(
  payload: CreateEventPayload,
  turnstileToken?: string | null
): CreateEventPayload {
  return {
    ...payload,
    turnstileToken: turnstileToken?.trim() || undefined,
  };
}
