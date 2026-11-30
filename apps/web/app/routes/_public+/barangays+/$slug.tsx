import { ArrowLeft, Calendar, ExternalLink, MapPin, Plus } from "lucide-react";
import {
  Link,
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { EventCard } from "~/components/EventCard";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "~/components/ui/empty";
import { Separator } from "~/components/ui/separator";
import { getBarangayBySlug } from "~/lib/api";
import { useBarangayQuery } from "~/lib/queries";

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  {
    title: data
      ? `Barangay ${data.name} Events | Better Cabanatuan`
      : "Barangay Hub | Better Cabanatuan",
  },
];

export async function loader({ params }: LoaderFunctionArgs) {
  if (!params.slug) throw new Response("Not Found", { status: 404 });
  return getBarangayBySlug(params.slug);
}

export default function BarangayHubPage() {
  const initial = useLoaderData<typeof loader>();
  const { data: barangay = initial } = useBarangayQuery({
    slug: initial.slug,
    initialData: initial,
  });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/barangays">
            <ArrowLeft data-icon="inline-start" />
            All 89 barangays
          </Link>
        </Button>
      </div>

      <section className="overflow-hidden rounded-md border border-border bg-card">
        <div className="relative h-56 w-full bg-brand-hero sm:h-72">
          {barangay.imageUrl && (
            <img
              src={barangay.imageUrl}
              alt={`Barangay ${barangay.name}, Cabanatuan City`}
              className="size-full object-cover"
              onError={(event) => {
                if (barangay.remoteImageUrl && event.currentTarget.src !== barangay.remoteImageUrl) {
                  event.currentTarget.src = barangay.remoteImageUrl;
                }
              }}
            />
          )}
          <div aria-hidden="true" className="hero-frost-mask absolute inset-0" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#003D8D]/90 via-[#003D8D]/55 to-[#00295E]/25"
          />

          <div className="absolute right-6 bottom-6 left-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-1.5 text-white">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-brand-tint-strong">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Cabanatuan City, Nueva Ecija
                </span>
                {barangay.isPoblacion && (
                  <Badge className="border border-white/25 bg-white/15 text-white backdrop-blur-sm">
                    Urban barangay
                  </Badge>
                )}
              </div>
              <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.025em] sm:text-4xl">
                Barangay {barangay.name}
              </h1>
            </div>

            <Button
              asChild
              className="self-start bg-white text-brand-hero hover:bg-brand-tint sm:self-auto"
            >
              <Link to={`/events/submit?barangay=${barangay.slug}`}>
                <Plus data-icon="inline-start" />
                Submit event
              </Link>
            </Button>
          </div>
        </div>

        {barangay.imageSourceUrl && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-6 py-2.5 text-xs text-muted-foreground">
            <span>
              Photo by{" "}
              <strong className="font-medium text-foreground">
                {barangay.imageAttribution || "Wikimedia Commons contributor"}
              </strong>{" "}
              ({barangay.imageLicense || "CC BY-SA"})
            </span>
            <a
              href={barangay.imageSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Wikimedia Commons
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-[-0.015em] text-foreground">
            Upcoming in Brgy. {barangay.name}
          </h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {barangay.events.length} listed
          </span>
        </div>

        {barangay.events.length > 0 ? (
          <div className="flex flex-col gap-3">
            {barangay.events.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        ) : (
          <Empty className="border border-border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Calendar />
              </EmptyMedia>
              <EmptyTitle>
                No local events posted for {barangay.name} yet
              </EmptyTitle>
              <EmptyDescription>
                Post an upcoming barangay assembly, SK basketball game, fiesta,
                or medical mission so residents can find it here.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild size="sm">
                <Link to={`/events/submit?barangay=${barangay.slug}`}>
                  <Plus data-icon="inline-start" />
                  Post event for Brgy. {barangay.name}
                </Link>
              </Button>
            </EmptyContent>
          </Empty>
        )}
      </section>

      {barangay.cityWideEvents.length > 0 && (
        <>
          <Separator />
          <section className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-bold tracking-[-0.015em] text-foreground">
                Open city-wide Cabanatuan events
              </h2>
              <p className="text-xs text-muted-foreground">
                City-wide festivals, job fairs, and services open to residents
                of Brgy. {barangay.name}.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {barangay.cityWideEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
