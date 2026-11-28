import { cn } from "cn";
import { ExternalLink, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";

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

export default function PublicLayout() {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const [clock, setClock] = useState<string>("GMT+8");

  useEffect(() => {
    setClock(formatManilaClock());
    const id = window.setInterval(() => setClock(formatManilaClock()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Crisp white Better Cabanatuan sticky civic header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex items-center gap-2.5 transition-opacity duration-150 hover:opacity-85"
            >
              <img
                src="/images/better-cabanatuan-logo.svg"
                alt="Better Cabanatuan"
                className="h-8 w-auto"
              />
            </Link>
            <Badge variant="secondary" className="font-semibold">
              Events
            </Badge>
          </div>

          <nav
            aria-label="Main navigation"
            className="flex items-center gap-4 sm:gap-6"
          >
            <span className="hidden text-xs font-medium tabular-nums text-muted-foreground lg:inline">
              {clock}
            </span>

            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  "text-sm font-medium transition-colors duration-150",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )
              }
            >
              Events
            </NavLink>

            <NavLink
              to="/barangays"
              className={({ isActive }) =>
                cn(
                  "text-sm font-medium transition-colors duration-150",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )
              }
            >
              Barangays
            </NavLink>

            <a
              href="https://bettercabanatuan.org"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground md:inline-flex"
            >
              City portal
              <ExternalLink className="size-3.5 opacity-60" aria-hidden="true" />
            </a>

            <Button asChild size="sm">
              <Link to="/events/submit">
                <Plus data-icon="inline-start" />
                Submit event
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      {isHome ? (
        <main className="flex-1">
          <Outlet />
        </main>
      ) : (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      )}

      {/* Official Better Cabanatuan inverse charcoal footer (#1A1A1A) */}
      <footer className="bg-surface-inverse text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-white/70 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/"
              className="font-semibold text-white transition-opacity duration-150 hover:opacity-85"
            >
              events.bettercabanatuan.org
            </Link>
            <Link
              to="/barangays"
              className="transition-colors duration-150 hover:text-white"
            >
              All 89 barangays
            </Link>
            <Link
              to="/events/submit"
              className="transition-colors duration-150 hover:text-white"
            >
              Submit event
            </Link>
            <a
              href="https://bettercabanatuan.org"
              target="_blank"
              rel="noreferrer"
              className="transition-colors duration-150 hover:text-white"
            >
              bettercabanatuan.org
            </a>
          </div>
          <p className="text-white/60">
            Community-run events directory for Cabanatuan City, Nueva Ecija.
          </p>
        </div>
      </footer>
    </div>
  );
}
