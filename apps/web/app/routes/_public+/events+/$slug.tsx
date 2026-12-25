import { cn } from "cn";
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Share2,
} from "lucide-react";
import { useState } from "react";
import {
  Link,
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Separator } from "~/components/ui/separator";
import {
  CATEGORY_META,
  formatTime,
  getEventBySlug,
  ORGANIZER_BADGE,
} from "~/lib/api";
import { escapeIcsText } from "~/lib/ics";
import { isSafeHttpUrl, safeMediaUrl } from "~/lib/safe-url";
import { useEventQuery } from "~/lib/queries";

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  {
    title: data
      ? `${data.title} | Better Cabanatuan Events`
      : "Event Details | Better Cabanatuan",
  },
];

export async function loader({ params }: LoaderFunctionArgs) {
  if (!params.slug) throw new Response("Not Found", { status: 404 });
  return getEventBySlug(params.slug);
}

export default function EventDetailPage() {
  const initial = useLoaderData<typeof loader>();
  const { data: event = initial } = useEventQuery({
    slug: initial.slug,
    initialData: initial,
  });

  const [copied, setCopied] = useState(false);

  const category = CATEGORY_META[event.category] ?? {
    label: event.category,
    dotClass: "bg-muted-foreground",
  };
  const orgBadge =
    ORGANIZER_BADGE[event.organizerType] ?? ORGANIZER_BADGE.COMMUNITY;

  const poster =
    safeMediaUrl(event.posterUrl) || safeMediaUrl(event.barangay?.imageUrl) || null;
  const sourceUrl = isSafeHttpUrl(event.sourceUrl) ? event.sourceUrl : null;

  const fullDate = new Intl.DateTimeFormat("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(event.startAt));

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    event.mapsQuery || `${event.venue}, Cabanatuan City, Nueva Ecija`
  )}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Event link copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the link. Copy it from your address bar.");
    }
  };

  const handleDownloadIcs = () => {
    const fmt = (iso: string) =>
      new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const start = fmt(event.startAt);
    const end = fmt(
      event.endAt ||
        new Date(
          new Date(event.startAt).getTime() + 2 * 60 * 60 * 1000
        ).toISOString()
    );
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//BetterCabanatuan//Events//EN",
      "BEGIN:VEVENT",
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${escapeIcsText(event.title)}`,
      `LOCATION:${escapeIcsText(event.venue)}`,
      `DESCRIPTION:${escapeIcsText(event.description)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event.slug}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Calendar file downloaded.");
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/">
            <ArrowLeft data-icon="inline-start" />
            Back to events
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[340px_1fr]">
        <div className="flex flex-col gap-4">
          {poster ? (
            <Dialog>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="group relative block aspect-square w-full overflow-hidden rounded-md border border-border bg-muted text-left"
                >
                  <img
                    src={poster}
                    alt={event.title}
                    className="media-zoom size-full object-cover"
                  />
                  <span className="absolute right-3 bottom-3 rounded-md bg-card/90 px-3 py-1 text-xs font-medium text-foreground shadow-xs backdrop-blur-sm">
                    View full poster
                  </span>
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl p-3">
                <DialogTitle className="sr-only">{event.title}</DialogTitle>
                <img
                  src={poster}
                  alt={event.title}
                  className="max-h-[82vh] w-full rounded-md object-contain"
                />
              </DialogContent>
            </Dialog>
          ) : (
            <div className="flex aspect-square w-full items-center justify-center rounded-md border border-border bg-card text-sm text-muted-foreground">
              No poster attached
            </div>
          )}

          <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-4">
            <h2 className="text-xs font-medium text-muted-foreground">
              Hosted by
            </h2>
            <div className="font-semibold text-foreground">
              {event.organizerName}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5 font-normal">
                {orgBadge.verified && (
                  <CheckCircle2 className="text-civic-green" aria-hidden="true" />
                )}
                {orgBadge.label}
              </Badge>
              {event.barangay && (
                <Button asChild variant="secondary" size="xs">
                  <Link to={`/barangays/${event.barangay.slug}`}>
                    Brgy. {event.barangay.name}
                    <ArrowRight data-icon="inline-end" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5 font-normal">
                <span
                  className={cn("size-1.5 rounded-full", category.dotClass)}
                  aria-hidden="true"
                />
                {category.label}
              </Badge>
              {event.isCityWide && <Badge>City-wide</Badge>}
              {event.isFree && (
                <Badge variant="secondary">Free admission</Badge>
              )}
            </div>

            <h1 className="text-2xl leading-[1.12] font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
              {event.title}
            </h1>
          </div>

          <div className="flex flex-col gap-3.5 rounded-md border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-brand-hero">
                <Clock className="size-4" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="text-sm font-semibold text-foreground">
                  {fullDate}
                </div>
                <div className="text-xs tabular-nums text-muted-foreground">
                  {formatTime(event.startAt)}
                  {event.endAt ? ` to ${formatTime(event.endAt)}` : ""}
                </div>
              </div>
            </div>

            <Separator />

            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-brand-hero">
                <MapPin className="size-4" aria-hidden="true" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="text-sm font-semibold text-foreground">
                  {event.venue}
                </div>
                <div className="text-xs text-muted-foreground">
                  {event.barangay
                    ? `Barangay ${event.barangay.name}, Cabanatuan City`
                    : "Cabanatuan City, Nueva Ecija"}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild size="sm">
                <a href={mapsUrl} target="_blank" rel="noreferrer">
                  <MapPin data-icon="inline-start" />
                  Open directions
                  <ExternalLink data-icon="inline-end" />
                </a>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadIcs}
              >
                <CalendarPlus data-icon="inline-start" />
                Save to calendar
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyShare}
              >
                {copied ? (
                  <>
                    <Check data-icon="inline-start" />
                    Copied
                  </>
                ) : (
                  <>
                    <Share2 data-icon="inline-start" />
                    Copy link
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              About this event
            </h2>
            <Separator />
            <p className="max-w-[68ch] whitespace-pre-line text-sm leading-relaxed text-foreground/85">
              {event.description}
            </p>
            {sourceUrl && (
              <div>
                <Button asChild variant="link" size="sm" className="px-0">
                  <a href={sourceUrl} target="_blank" rel="noreferrer">
                    View original announcement
                    <ExternalLink data-icon="inline-end" />
                  </a>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
