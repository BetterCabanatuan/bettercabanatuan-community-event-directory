import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowUpDown, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "~/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import type { Barangay } from "~/lib/api";

export interface BarangaysTableProps {
  barangays: Barangay[];
}

export function BarangaysTable({ barangays }: BarangaysTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "eventsCount", desc: true },
  ]);

  const columns = useMemo<ColumnDef<Barangay>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="-ml-2 text-muted-foreground hover:text-foreground"
          >
            Barangay
            <ArrowUpDown data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) => {
          const b = row.original;
          return (
            <Link
              to={`/barangays/${b.slug}`}
              className="group flex items-center gap-3"
            >
              <img
                src={b.imageUrl || ""}
                alt={`Barangay ${b.name}`}
                loading="lazy"
                className="h-10 w-14 shrink-0 rounded-md border border-border object-cover"
                onError={(event) => {
                  if (b.remoteImageUrl && event.currentTarget.src !== b.remoteImageUrl) {
                    event.currentTarget.src = b.remoteImageUrl;
                  }
                }}
              />
              <div className="flex flex-col">
                <span className="font-medium text-foreground transition-colors duration-150 group-hover:text-primary">
                  Brgy. {b.name}
                </span>
                <span className="text-xs text-muted-foreground">/{b.slug}</span>
              </div>
            </Link>
          );
        },
      },
      {
        accessorKey: "isPoblacion",
        header: ({ column }) => (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="-ml-2 text-muted-foreground hover:text-foreground"
          >
            Classification
            <ArrowUpDown data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) =>
          row.original.isPoblacion ? (
            <Badge variant="secondary">Urban</Badge>
          ) : (
            <Badge variant="outline">Rural</Badge>
          ),
      },
      {
        id: "eventsCount",
        accessorFn: (row) => row._count?.events ?? 0,
        header: ({ column }) => (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="-ml-2 text-muted-foreground hover:text-foreground"
          >
            Upcoming events
            <ArrowUpDown data-icon="inline-end" />
          </Button>
        ),
        cell: ({ getValue }) => {
          const count = Number(getValue());
          return count > 0 ? (
            <Badge variant="secondary" className="tabular-nums">
              {count} {count === 1 ? "event" : "events"}
            </Badge>
          ) : (
            <span className="text-xs tabular-nums text-muted-foreground">0</span>
          );
        },
      },
      {
        id: "photoCredit",
        header: () => (
          <span className="text-xs font-medium text-muted-foreground">
            Photo credit
          </span>
        ),
        cell: ({ row }) => {
          const b = row.original;
          return b.imageSourceUrl ? (
            <a
              href={b.imageSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors duration-150 hover:text-primary"
            >
              {b.imageAttribution || "Wikimedia Commons"}
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-xs text-muted-foreground">None</span>
          );
        },
      },
      {
        id: "actions",
        header: () => null,
        cell: ({ row }) => (
          <div className="text-right">
            <Button asChild variant="outline" size="xs">
              <Link to={`/barangays/${row.original.slug}`}>Open hub</Link>
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: barangays,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 15,
      },
    },
  });

  return (
    <div className="overflow-hidden rounded-md border border-border bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className="border-border bg-muted/50 hover:bg-muted/50"
            >
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} className="px-4 py-3">
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="px-4 py-10 text-center text-sm text-muted-foreground"
              >
                No barangays match your search.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="px-4 py-3 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        <div className="tabular-nums">
          Page{" "}
          <strong className="font-semibold text-foreground">
            {table.getState().pagination.pageIndex + 1}
          </strong>{" "}
          of{" "}
          <strong className="font-semibold text-foreground">
            {Math.max(table.getPageCount(), 1)}
          </strong>
          , {barangays.length} barangays
        </div>

        <div className="flex items-center gap-2">
          <NativeSelect
            aria-label="Rows per page"
            size="sm"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[15, 30, 50, 89].map((size) => (
              <NativeSelectOption key={size} value={size}>
                Show {size}
              </NativeSelectOption>
            ))}
          </NativeSelect>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft data-icon="inline-start" />
            Previous
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
            <ChevronRight data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </div>
  );
}
