import {
  Check,
  LogOut,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, type MetaFunction } from "react-router";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "~/components/ui/empty";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Spinner } from "~/components/ui/spinner";
import {
  approveAdminEvent,
  CATEGORY_META,
  checkAdminSession,
  type CommunityEvent,
  deleteAdminEvent,
  getAdminEvents,
  rejectAdminEvent,
  unlockAdmin,
} from "~/lib/api";

const STORAGE_KEY = "bc_admin_secret";
const STATUS_FILTERS = ["PENDING", "PUBLISHED", "REJECTED", "all"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

export const meta: MetaFunction = () => [
  { title: "Moderation | Better Cabanatuan Events" },
  { name: "robots", content: "noindex, nofollow" },
];

function readStoredSecret(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function storeSecret(secret: string) {
  try {
    sessionStorage.setItem(STORAGE_KEY, secret);
  } catch {
    // Ignore storage failures; the in-memory secret still works for this visit.
  }
}

function clearStoredSecret() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export default function AdminModerationPage() {
  const [secretInput, setSecretInput] = useState("");
  const [secret, setSecret] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusFilter>("PENDING");
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [actingId, setActingId] = useState<number | null>(null);

  const unlocked = Boolean(secret);

  const loadEvents = useCallback(
    async (nextSecret: string, nextStatus: StatusFilter) => {
      setLoading(true);
      try {
        const rows = await getAdminEvents(nextSecret, { status: nextStatus });
        setEvents(rows);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not load submissions.";
        toast.error(message);
        if (message.toLowerCase().includes("invalid admin")) {
          clearStoredSecret();
          setSecret("");
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const stored = readStoredSecret();
    if (!stored) return;
    void checkAdminSession(stored)
      .then(() => {
        setSecret(stored);
      })
      .catch(() => {
        clearStoredSecret();
      });
  }, []);

  useEffect(() => {
    if (!secret) return;
    void loadEvents(secret, status);
  }, [loadEvents, secret, status]);

  const countsLabel = useMemo(() => {
    if (status === "all") return `${events.length} submissions`;
    return `${events.length} ${status.toLowerCase()}`;
  }, [events.length, status]);

  const handleUnlock = async (event: FormEvent) => {
    event.preventDefault();
    setUnlocking(true);
    setUnlockError(null);
    try {
      await unlockAdmin({ secret: secretInput });
      storeSecret(secretInput);
      setSecret(secretInput);
      setSecretInput("");
    } catch (error) {
      setUnlockError(
        error instanceof Error ? error.message : "Could not unlock moderation."
      );
    } finally {
      setUnlocking(false);
    }
  };

  const handleLock = () => {
    clearStoredSecret();
    setSecret("");
    setEvents([]);
  };

  const runAction = async (
    id: number,
    action: "approve" | "reject" | "delete"
  ) => {
    if (!secret) return;
    if (action === "delete" && !window.confirm("Delete this submission permanently?")) {
      return;
    }
    setActingId(id);
    try {
      if (action === "approve") await approveAdminEvent(secret, id);
      if (action === "reject") await rejectAdminEvent(secret, id);
      if (action === "delete") await deleteAdminEvent(secret, id);
      toast.success(
        action === "approve"
          ? "Event published."
          : action === "reject"
            ? "Event rejected."
            : "Event deleted."
      );
      await loadEvents(secret, status);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update the submission."
      );
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/images/better-cabanatuan-logo.svg"
                alt="Better Cabanatuan"
                className="h-8 w-auto"
              />
            </Link>
            <Badge variant="secondary">Moderation</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/">Public site</Link>
            </Button>
            {unlocked && (
              <Button type="button" variant="outline" size="sm" onClick={handleLock}>
                <LogOut data-icon="inline-start" />
                Lock
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
        {!unlocked ? (
          <Card className="mx-auto w-full max-w-md border border-border shadow-none ring-0">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-md bg-secondary text-brand-hero">
                  <Shield className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle>Unlock moderation</CardTitle>
                  <CardDescription>
                    Enter the admin secret to review community event submissions.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form className="flex flex-col gap-4" onSubmit={handleUnlock}>
                {unlockError && (
                  <Alert variant="destructive">
                    <AlertTitle>Could not unlock</AlertTitle>
                    <AlertDescription>{unlockError}</AlertDescription>
                  </Alert>
                )}
                <div className="flex flex-col gap-2">
                  <Label htmlFor="admin-secret">Admin secret</Label>
                  <Input
                    id="admin-secret"
                    type="password"
                    autoComplete="current-password"
                    value={secretInput}
                    onChange={(event) => setSecretInput(event.target.value)}
                    required
                  />
                </div>
                <Button type="submit" disabled={unlocking || !secretInput.trim()}>
                  {unlocking && <Spinner data-icon="inline-start" />}
                  {unlocking ? "Checking secret..." : "Unlock"}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold tracking-[-0.02em]">
                Event submissions
              </h1>
              <p className="text-sm text-muted-foreground">
                Approve listings to publish them, reject spam or incomplete
                posts, or delete a submission entirely.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {STATUS_FILTERS.map((filter) => (
                <Button
                  key={filter}
                  type="button"
                  size="sm"
                  variant={status === filter ? "default" : "outline"}
                  onClick={() => setStatus(filter)}
                >
                  {filter === "all" ? "All" : filter}
                </Button>
              ))}
              <span className="text-xs tabular-nums text-muted-foreground">
                {countsLabel}
              </span>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner />
                Loading submissions...
              </div>
            ) : events.length === 0 ? (
              <Empty className="border border-border bg-card">
                <EmptyHeader>
                  <EmptyTitle>No submissions in this view</EmptyTitle>
                  <EmptyDescription>
                    New community posts land here as pending until a moderator
                    publishes or rejects them.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-3">
                {events.map((event) => {
                  const category =
                    CATEGORY_META[event.category]?.label ?? event.category;
                  const busy = actingId === event.id;
                  return (
                    <Card
                      key={event.id}
                      className="border border-border shadow-none ring-0"
                    >
                      <CardHeader>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-col gap-1">
                            <CardTitle className="text-lg">{event.title}</CardTitle>
                            <CardDescription>
                              {event.organizerName} · {event.venue}
                            </CardDescription>
                          </div>
                          <Badge
                            variant={
                              event.status === "PUBLISHED"
                                ? "default"
                                : event.status === "REJECTED"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {event.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="flex flex-col gap-4">
                        <p className="text-sm leading-relaxed text-foreground/85">
                          {event.description}
                        </p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>{category}</span>
                          <span>
                            {new Date(event.startAt).toLocaleString("en-PH", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </span>
                          {event.barangay && <span>Brgy. {event.barangay.name}</span>}
                          {event.isCityWide && <span>City-wide</span>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {event.status !== "PUBLISHED" && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() => void runAction(event.id, "approve")}
                            >
                              <Check data-icon="inline-start" />
                              Approve
                            </Button>
                          )}
                          {event.status !== "REJECTED" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => void runAction(event.id, "reject")}
                            >
                              <X data-icon="inline-start" />
                              Reject
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={busy}
                            onClick={() => void runAction(event.id, "delete")}
                          >
                            <Trash2 data-icon="inline-start" />
                            Delete
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
