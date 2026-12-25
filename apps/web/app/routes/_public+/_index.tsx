import { cn } from "cn";
import {
  ArrowRight,
  Calendar,
  Clock,
  Landmark,
  MapPin,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { EventCard } from "~/components/EventCard";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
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
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import {
  CATEGORY_META,
  type CommunityEvent,
  formatDayHeading,
  getBarangays,
  getEvents,
} from "~/lib/api";
import { useBarangaysQuery, useEventsQuery } from "~/lib/queries";

export interface WhenOption {
  key: string;
  label: string;
}

export interface DayGroup {
  iso: string;
  items: CommunityEvent[];
}

export interface BarangayTabOption {
  key: "featured" | "urban" | "rural";
  label: string;
}

export const meta: MetaFunction = () => [
  { title: "Cabanatuan City Events | Better Cabanatuan" },
  {
    name: "description",
    content:
      "Public fiestas, free medical missions, SK basketball leagues, job fairs, and barangay announcements across all 89 barangays of Cabanatuan City.",
  },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const barangay = url.searchParams.get("barangay") || "all";
  const category = url.searchParams.get("category") || "all";
  const when = url.searchParams.get("when") || "all";
  const search = url.searchParams.get("search") || "";

  const [events, allEvents, barangays] = await Promise.all([
    getEvents({ barangay, category, when, search }),
    getEvents(),
    getBarangays(),
  ]);

  return {
    events,
    allEvents,
    barangays,
    filters: { barangay, category, when, search },
  };
}

const WHEN_OPTIONS: WhenOption[] = [
  { key: "all", label: "All upcoming" },
  { key: "today", label: "Today" },
  { key: "weekend", label: "This weekend" },
  { key: "week", label: "Next 7 days" },
];

const BARANGAY_TABS: BarangayTabOption[] = [
  { key: "featured", label: "Featured" },
  { key: "urban", label: "Urban" },
  { key: "rural", label: "Rural" },
];

function formatManilaClock(): string {
  return (
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Manila",
    }).format(new Date()) + " GMT+8"
  );
}

function getInitials(name: string): string {
  return name
    .replace(/\([^)]*\)/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function HomeLandingPage() {
  const initial = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [clock, setClock] = useState<string>("GMT+8");
  const [heroBarangay, setHeroBarangay] = useState<string>(
    initial.filters.barangay === "all" ? "" : initial.filters.barangay
  );
  const [showSearch, setShowSearch] = useState<boolean>(
    Boolean(initial.filters.search)
  );
  const [barangayTab, setBarangayTab] = useState<
    "featured" | "urban" | "rural"
  >("featured");

  useEffect(() => {
    setClock(formatManilaClock());
    const id = window.setInterval(() => setClock(formatManilaClock()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const filters = {
    barangay: searchParams.get("barangay") || initial.filters.barangay,
    category: searchParams.get("category") || initial.filters.category,
    when: searchParams.get("when") || initial.filters.when,
    search: searchParams.get("search") ?? initial.filters.search,
  };

  const { data: events = initial.events, isFetching } = useEventsQuery({
    params: filters,
    initialData: initial.events,
  });

  const { data: allEvents = initial.allEvents } = useEventsQuery({
    initialData: initial.allEvents,
  });

  const { data: barangays = initial.barangays } = useBarangaysQuery({
    initialData: initial.barangays,
  });

  useEffect(() => {
    if (filters.barangay && filters.barangay !== "all") {
      try {
        localStorage.setItem("bc_home_barangay", filters.barangay);
      } catch {
        // Ignore storage failures in private browsing or locked-down clients.
      }
    }
  }, [filters.barangay]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { preventScrollReset: true });
  };

  const activeBarangayObj = barangays.find((b) => b.slug === filters.barangay);

  const groupedDays = useMemo<DayGroup[]>(() => {
    const map = new Map<string, DayGroup>();
    for (const ev of events) {
      const d = new Date(ev.startAt);
      const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!map.has(dayKey)) {
        map.set(dayKey, { iso: ev.startAt, items: [] });
      }
      map.get(dayKey)!.items.push(ev);
    }
    return Array.from(map.values());
  }, [events]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allEvents.length };
    for (const ev of allEvents) {
      counts[ev.category] = (counts[ev.category] ?? 0) + 1;
    }
    return counts;
  }, [allEvents]);

  const exploredBarangays = useMemo(() => {
    if (barangayTab === "urban") {
      return barangays.filter((b) => b.isPoblacion).slice(0, 16);
    }
    if (barangayTab === "rural") {
      return barangays.filter((b) => !b.isPoblacion).slice(0, 16);
    }
    return [...barangays]
      .sort((a, b) => (b._count?.events ?? 0) - (a._count?.events ?? 0))
      .slice(0, 16);
  }, [barangays, barangayTab]);

  const heroImage =
    activeBarangayObj?.imageUrl || "/images/cabanatuan-hero.jpg";

  const hasActiveFilters =
    filters.barangay !== "all" ||
    filters.category !== "all" ||
    filters.when !== "all" ||
    Boolean(filters.search);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Better Cabanatuan royal-blue hero (#003D8D) paired with Luma progressive photo framing */}
      <section className="relative overflow-hidden bg-brand-hero text-white">
        <img
          src={heroImage}
          alt={
            activeBarangayObj
              ? `Barangay ${activeBarangayObj.name}, Cabanatuan City`
              : "Plaza Lucero and Cabanatuan Cathedral in Cabanatuan City"
          }
          className="absolute inset-0 size-full object-cover object-center opacity-45"
          onError={(event) => {
            if (
              activeBarangayObj?.remoteImageUrl &&
              event.currentTarget.src !== activeBarangayObj.remoteImageUrl
            ) {
              event.currentTarget.src = activeBarangayObj.remoteImageUrl;
            }
          }}
        />

        <div aria-hidden="true" className="hero-frost-mask absolute inset-0" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#003D8D] via-[#003D8D]/90 to-[#00295E]/45"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex max-w-2xl flex-col gap-5">
            <h1 className="text-4xl leading-[1.06] font-semibold tracking-[-0.03em] text-white sm:text-5xl">
              {activeBarangayObj
                ? `Barangay ${activeBarangayObj.name}`
                : "Cabanatuan City"}
              <span className="mt-1 block text-brand-tint-strong">
                Community events, made clear.
              </span>
            </h1>

            <p className="max-w-[56ch] text-base leading-relaxed text-white/85">
              Barangay fiestas, free medical missions, SK basketball leagues,
              and PESO job fairs across all 89 barangays of Cabanatuan City.
            </p>

            {/* White civic selector bar matching bettercabanatuan.org's hero search box */}
            <div className="flex flex-col gap-2 rounded-md bg-white p-2 shadow-sm sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2 pl-2">
                <MapPin
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <Select
                  value={heroBarangay || "all"}
                  onValueChange={(val) => {
                    setHeroBarangay(val);
                    updateFilter("barangay", val);
                  }}
                >
                  <SelectTrigger className="h-10 w-full border-0 bg-transparent px-1 text-sm font-medium text-foreground shadow-none focus-visible:ring-0">
                    <SelectValue placeholder="Choose your barangay" />
                  </SelectTrigger>
                  <SelectContent className="max-h-80">
                    <SelectGroup>
                      <SelectItem value="all">
                        All 89 barangays in Cabanatuan City
                      </SelectItem>
                      {barangays.map((b) => (
                        <SelectItem key={b.slug} value={b.slug}>
                          Brgy. {b.name}
                          {(b._count?.events ?? 0) > 0
                            ? ` (${b._count?.events})`
                            : ""}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                size="lg"
                onClick={() => {
                  if (heroBarangay && heroBarangay !== "all") {
                    navigate(`/barangays/${heroBarangay}`);
                  } else {
                    document
                      .getElementById("events-timeline")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="h-10 rounded-md bg-brand-hero px-6 text-sm font-semibold text-white hover:bg-brand-navy"
              >
                {heroBarangay && heroBarangay !== "all"
                  ? "Open barangay hub"
                  : "Browse events"}
              </Button>
            </div>

            {/* Translucent civic quick-filter pills matching bettercabanatuan.org */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 text-brand-tint-strong tabular-nums">
                <Clock className="size-3.5" aria-hidden="true" />
                {clock}
              </span>
              {Object.entries(CATEGORY_META)
                .slice(0, 4)
                .map(([key, meta]) => {
                  const active = filters.category === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        updateFilter("category", active ? "all" : key);
                        document
                          .getElementById("events-timeline")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-[background-color,border-color] duration-150",
                        active
                          ? "border-white bg-white text-brand-hero"
                          : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                      )}
                    >
                      {meta.label}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </section>

      {/* Chronological Luma timeline on clean light civic canvas */}
      <section
        id="events-timeline"
        className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_296px]">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-foreground">
                  Upcoming events
                </h2>
                <Badge variant="secondary" className="tabular-nums">
                  {events.length} listed
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link to="/events/submit">
                    <Plus data-icon="inline-start" />
                    Submit event
                  </Link>
                </Button>

                <Button
                  type="button"
                  size="icon-sm"
                  variant="outline"
                  aria-label="Toggle event search"
                  aria-expanded={showSearch}
                  onClick={() => setShowSearch((prev) => !prev)}
                >
                  <Search />
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {showSearch && (
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    defaultValue={filters.search}
                    onChange={(e) => updateFilter("search", e.target.value)}
                    placeholder="Search fiestas, medical missions, SK leagues, or venues"
                    className="h-10 bg-card pl-10"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <ToggleGroup
                  type="single"
                  variant="outline"
                  size="sm"
                  spacing={2}
                  value={filters.when}
                  onValueChange={(value) => {
                    if (value) updateFilter("when", value);
                  }}
                >
                  {WHEN_OPTIONS.map((opt) => (
                    <ToggleGroupItem key={opt.key} value={opt.key}>
                      {opt.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>

                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setHeroBarangay("");
                      setSearchParams({}, { preventScrollReset: true });
                    }}
                  >
                    <X data-icon="inline-start" />
                    Reset filters
                  </Button>
                )}
              </div>
            </div>

            <div
              className={cn(
                "transition-opacity duration-150",
                isFetching ? "opacity-75" : "opacity-100"
              )}
            >
              {groupedDays.length === 0 ? (
                <Empty className="border border-border bg-card">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Calendar />
                    </EmptyMedia>
                    <EmptyTitle>No events match these filters</EmptyTitle>
                    <EmptyDescription>
                      Reset your active filters to view all Cabanatuan City
                      events, or post a barangay announcement.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent className="flex-row justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setHeroBarangay("");
                        setSearchParams({}, { preventScrollReset: true });
                      }}
                    >
                      Reset filters
                    </Button>
                    <Button asChild size="sm">
                      <Link to="/events/submit">
                        <Plus data-icon="inline-start" />
                        Submit event
                      </Link>
                    </Button>
                  </EmptyContent>
                </Empty>
              ) : (
                <div className="relative flex flex-col gap-8 pl-6">
                  <div
                    aria-hidden="true"
                    className="absolute top-2 bottom-4 left-[5px] border-l border-dashed border-border"
                  />

                  {groupedDays.map((group) => {
                    const heading = formatDayHeading(group.iso);
                    return (
                      <div key={group.iso} className="relative flex flex-col gap-3">
                        <span
                          aria-hidden="true"
                          className="absolute top-[7px] -left-6 size-2.5 rounded-full bg-primary ring-4 ring-background"
                        />

                        <div className="flex items-baseline gap-2">
                          <span className="text-[15px] font-semibold text-foreground">
                            {heading.primary}
                          </span>
                          <span className="text-[15px] text-muted-foreground">
                            {heading.secondary}
                          </span>
                        </div>

                        <div className="flex flex-col gap-3">
                          {group.items.map((ev) => (
                            <EventCard key={ev.id} event={ev} />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sticky light civic sidebar */}
          <aside className="flex flex-col gap-6 lg:sticky lg:top-22 lg:self-start">
            <div className="flex flex-col gap-4 rounded-md border border-border bg-card p-5">
              <div className="flex size-11 items-center justify-center rounded-md bg-secondary text-brand-hero">
                <Landmark className="size-5" aria-hidden="true" />
              </div>

              <div className="flex flex-col gap-1.5">
                <h3 className="text-base font-semibold tracking-[-0.015em] text-foreground">
                  {activeBarangayObj
                    ? `Brgy. ${activeBarangayObj.name}`
                    : "Cabanatuan City"}
                </h3>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {activeBarangayObj
                    ? `Local public notices, SK leagues, fiestas, and open city-wide events for Barangay ${activeBarangayObj.name}.`
                    : "Public schedules from Barangay Councils, SK chapters, parishes, and city offices."}
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Button asChild>
                  <Link
                    to={
                      activeBarangayObj
                        ? `/events/submit?barangay=${activeBarangayObj.slug}`
                        : "/events/submit"
                    }
                  >
                    <Plus data-icon="inline-start" />
                    Submit event
                  </Link>
                </Button>

                {activeBarangayObj ? (
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/barangays/${activeBarangayObj.slug}`}>
                      Open barangay hub
                      <ArrowRight data-icon="inline-end" />
                    </Link>
                  </Button>
                ) : (
                  <Button asChild variant="outline" size="sm">
                    <Link to="/barangays">
                      All 89 barangays
                      <ArrowRight data-icon="inline-end" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground">
                Filter by category
              </h3>
              <div className="flex flex-col divide-y divide-border">
                <button
                  type="button"
                  onClick={() => updateFilter("category", "all")}
                  className={cn(
                    "flex items-center justify-between py-2.5 text-left text-xs transition-colors duration-150",
                    filters.category === "all"
                      ? "font-semibold text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>All categories</span>
                  <span className="tabular-nums">{categoryCounts.all ?? 0}</span>
                </button>
                {Object.entries(CATEGORY_META).map(([key, meta]) => {
                  const active = filters.category === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateFilter("category", key)}
                      className={cn(
                        "flex items-center justify-between py-2.5 text-left text-xs transition-colors duration-150",
                        active
                          ? "font-semibold text-primary"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={cn("size-2 rounded-full", meta.dotClass)}
                          aria-hidden="true"
                        />
                        {meta.label}
                      </span>
                      <span className="tabular-nums">
                        {categoryCounts[key] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </section>

      <Separator />

      {/* Explore local barangays section on crisp white card surface */}
      <section className="w-full bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-foreground">
                Explore local barangays
              </h2>
              <p className="text-sm text-muted-foreground">
                Open any barangay page for its cover photo, local schedule, and
                city-wide notices.
              </p>
            </div>

            <Button asChild variant="secondary" size="sm">
              <Link to="/barangays">
                View all 89
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          </div>

          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={2}
            value={barangayTab}
            onValueChange={(value) => {
              if (
                value === "featured" ||
                value === "urban" ||
                value === "rural"
              ) {
                setBarangayTab(value);
              }
            }}
          >
            {BARANGAY_TABS.map((tab) => (
              <ToggleGroupItem key={tab.key} value={tab.key}>
                {tab.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 md:grid-cols-4">
            {exploredBarangays.map((b) => (
              <Link
                key={b.slug}
                to={`/barangays/${b.slug}`}
                className="interactive-surface group flex items-center gap-3 rounded-md p-2 hover:bg-secondary/60"
              >
                <Avatar className="size-11 shrink-0 border border-border">
                  <AvatarImage
                    src={b.imageUrl || undefined}
                    alt={`Barangay ${b.name}`}
                    className="object-cover"
                    onError={(event) => {
                      if (
                        b.remoteImageUrl &&
                        event.currentTarget.src !== b.remoteImageUrl
                      ) {
                        event.currentTarget.src = b.remoteImageUrl;
                      }
                    }}
                  />
                  <AvatarFallback className="bg-secondary text-xs font-semibold text-brand-hero">
                    {getInitials(b.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-foreground transition-colors duration-150 group-hover:text-primary">
                    {b.name}
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {b._count?.events ?? 0}{" "}
                    {(b._count?.events ?? 0) === 1 ? "event" : "events"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
