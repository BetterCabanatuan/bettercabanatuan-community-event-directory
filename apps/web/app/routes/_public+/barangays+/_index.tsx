import { LayoutGrid, Search, Table2 } from "lucide-react";
import { useState } from "react";
import {
  Link,
  useLoaderData,
  useSearchParams,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { BarangaysTable } from "~/components/BarangaysTable";
import { Badge } from "~/components/ui/badge";
import { Input } from "~/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { getBarangays } from "~/lib/api";
import { useBarangaysQuery } from "~/lib/queries";

export interface ClassificationOption {
  key: string;
  label: string;
}

export const meta: MetaFunction = () => [
  { title: "All 89 Barangays of Cabanatuan City | Better Cabanatuan" },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const search = url.searchParams.get("search") || "";
  const urban = url.searchParams.get("urban") || "all";

  const barangays = await getBarangays({
    search: search || undefined,
    urban: urban === "all" ? undefined : urban,
  });

  return { barangays, search, urban };
}

const CLASSIFICATION_OPTIONS: ClassificationOption[] = [
  { key: "all", label: "All (89)" },
  { key: "true", label: "Urban" },
  { key: "false", label: "Rural" },
];

export default function BarangaysDirectoryPage() {
  const initial = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState<"grid" | "table">("grid");

  const search = searchParams.get("search") ?? initial.search;
  const urban = searchParams.get("urban") || initial.urban;

  const { data: barangays = initial.barangays } = useBarangaysQuery({
    params: {
      search: search || undefined,
      urban: urban === "all" ? undefined : urban,
    },
    initialData: initial.barangays,
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { preventScrollReset: true });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
            Cabanatuan City barangays
          </h1>
          <p className="text-sm text-muted-foreground">
            All 89 barangays in Nueva Ecija with local photos and published
            event counts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-medium tabular-nums text-muted-foreground">
            {barangays.length} shown
          </span>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={0}
            value={view}
            onValueChange={(value) => {
              if (value === "grid" || value === "table") setView(value);
            }}
          >
            <ToggleGroupItem value="grid" aria-label="Photo grid view">
              <LayoutGrid data-icon="inline-start" />
              Grid
            </ToggleGroupItem>
            <ToggleGroupItem value="table" aria-label="Sortable table view">
              <Table2 data-icon="inline-start" />
              Table
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            defaultValue={search}
            onChange={(e) => updateParam("search", e.target.value)}
            placeholder="Find a barangay such as Sumacab, Kapitan Pepe, Aduas, or Sangitan"
            className="h-10 bg-card pl-10"
          />
        </div>

        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={2}
          value={urban}
          onValueChange={(value) => {
            if (value) updateParam("urban", value);
          }}
        >
          {CLASSIFICATION_OPTIONS.map((opt) => (
            <ToggleGroupItem key={opt.key} value={opt.key}>
              {opt.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {view === "table" ? (
        <BarangaysTable barangays={barangays} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {barangays.map((b) => (
            <Link
              key={b.slug}
              to={`/barangays/${b.slug}`}
              className="interactive-surface group overflow-hidden rounded-md border border-border bg-card hover:border-primary/40"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                {b.imageUrl ? (
                  <img
                    src={b.imageUrl}
                    alt={`Barangay ${b.name}, Cabanatuan City`}
                    loading="lazy"
                    className="media-zoom size-full object-cover"
                    onError={(event) => {
                      if (b.remoteImageUrl && event.currentTarget.src !== b.remoteImageUrl) {
                        event.currentTarget.src = b.remoteImageUrl;
                      }
                    }}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-xs text-muted-foreground">
                    No photo
                  </div>
                )}
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  {b.isPoblacion && (
                    <Badge
                      variant="secondary"
                      className="bg-card/90 text-foreground backdrop-blur-sm"
                    >
                      Urban
                    </Badge>
                  )}
                  {(b._count?.events ?? 0) > 0 && (
                    <Badge className="tabular-nums">
                      {b._count?.events}{" "}
                      {b._count?.events === 1 ? "event" : "events"}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-0.5 p-3.5">
                <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground transition-colors duration-150 group-hover:text-primary">
                  Brgy. {b.name}
                </h2>
                <p className="truncate text-xs text-muted-foreground">
                  Cabanatuan City, Nueva Ecija
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
