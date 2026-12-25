import { cn } from "cn";
import { CheckCircle2, MapPin } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import {
  CATEGORY_META,
  type CommunityEvent,
  formatTime,
  ORGANIZER_BADGE,
} from "~/lib/api";
import { safeMediaUrl } from "~/lib/safe-url";

export interface EventCardProps {
  event: CommunityEvent;
}

export function EventCard({ event }: EventCardProps) {
  const category = CATEGORY_META[event.category] ?? {
    label: event.category,
    dotClass: "bg-muted-foreground",
  };
  const orgBadge =
    ORGANIZER_BADGE[event.organizerType] ?? ORGANIZER_BADGE.COMMUNITY;
  const thumb =
    safeMediaUrl(event.posterUrl) || safeMediaUrl(event.barangay?.imageUrl) || null;

  return (
    <Link
      to={`/events/${event.slug}`}
      className="interactive-surface group flex items-start justify-between gap-4 rounded-md border border-border bg-card p-4 hover:border-primary/40 hover:bg-card"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold tabular-nums text-primary">
            {formatTime(event.startAt)}
          </span>
          {event.isCityWide && <Badge variant="secondary">City-wide</Badge>}
        </div>

        <h3 className="text-[16px] font-semibold leading-snug tracking-[-0.015em] text-foreground transition-colors duration-150 group-hover:text-primary">
          {event.title}
        </h3>

        <div className="flex flex-col gap-1 text-[13px] text-muted-foreground">
          <div className="flex items-center gap-1.5 truncate">
            {orgBadge.verified && (
              <CheckCircle2
                className="size-3.5 shrink-0 text-civic-green"
                aria-hidden="true"
              />
            )}
            <span className="truncate">{event.organizerName}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <MapPin
              className="size-3.5 shrink-0 text-muted-foreground/70"
              aria-hidden="true"
            />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <Badge variant="outline" className="gap-1.5 font-normal">
            <span
              className={cn("size-1.5 rounded-full", category.dotClass)}
              aria-hidden="true"
            />
            {category.label}
          </Badge>
          {event.barangay && (
            <Badge variant="secondary" className="font-medium">
              Brgy. {event.barangay.name}
            </Badge>
          )}
        </div>
      </div>

      <div className="relative size-24 shrink-0 overflow-hidden rounded-md border border-border bg-muted sm:size-28">
        {thumb ? (
          <img
            src={thumb}
            alt={event.title}
            loading="lazy"
            className="media-zoom size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-xs font-medium text-muted-foreground">
            Cabanatuan
          </div>
        )}
      </div>
    </Link>
  );
}
