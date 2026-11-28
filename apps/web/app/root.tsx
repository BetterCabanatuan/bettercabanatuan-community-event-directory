import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import type { Route } from "./+types/root";
import "./app.css";
import { Button } from "./components/ui/button";
import { Toaster } from "./components/ui/sonner";
import { createQueryClient } from "./lib/query-client";

export interface LayoutProps {
  children: ReactNode;
}

export const links: Route.LinksFunction = () => [];

export function Layout({ children }: LayoutProps) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="bg-background text-foreground antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster />
    </QueryClientProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Page unavailable";
  let message =
    "BetterCabanatuan Events could not load this page. Try returning to the main schedule.";

  if (isRouteErrorResponse(error)) {
    title = `${error.status} ${error.statusText || "Error"}`;
    message =
      error.status === 404
        ? "That event or barangay page does not exist. Check the address or browse the full directory."
        : String(error.data || message);
  } else if (error instanceof Error) {
    message = error.message;
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <img
        src="/images/better-cabanatuan-logo.svg"
        alt="Better Cabanatuan"
        className="h-10 w-auto"
      />
      <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
        {title}
      </h1>
      <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
      <Button asChild className="mt-2">
        <a href="/">Return to events</a>
      </Button>
    </main>
  );
}
