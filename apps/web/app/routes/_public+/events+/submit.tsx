import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, CalendarCheck2, CheckCircle2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Link,
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { toast } from "sonner";
import {
  getTurnstileSiteKey,
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "~/components/TurnstileWidget";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "~/components/ui/native-select";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import {
  CATEGORY_META,
  getBarangays,
  getPublicConfig,
  ORGANIZER_BADGE,
} from "~/lib/api";
import { useBarangaysQuery, useCreateEventMutation } from "~/lib/queries";
import {
  type CreateEventFormValues,
  createEventSchema,
  toCreateEventPayload,
  withTurnstileToken,
} from "~/lib/schemas/event.schema";

export const meta: MetaFunction = () => [
  { title: "Submit an Event | Better Cabanatuan Events" },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const preselectedBarangay = url.searchParams.get("barangay") || "city-wide";
  const [barangays, config] = await Promise.all([
    getBarangays(),
    getPublicConfig().catch(() => ({ turnstileSiteKey: null })),
  ]);
  return {
    barangays,
    preselectedBarangay,
    turnstileSiteKey: getTurnstileSiteKey(config.turnstileSiteKey) ?? null,
  };
}

export default function SubmitEventPage() {
  const initial = useLoaderData<typeof loader>();

  const { data: barangays = initial.barangays } = useBarangaysQuery({
    initialData: initial.barangays,
  });

  const createMutation = useCreateEventMutation();
  const todayStr = new Date().toISOString().split("T")[0];
  const turnstileSiteKey = initial.turnstileSiteKey;
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);
  const handleTurnstileToken = useCallback((token: string | null) => {
    setTurnstileToken(token);
  }, []);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateEventFormValues>({
    resolver: zodResolver(createEventSchema),
    mode: "onBlur",
    defaultValues: {
      title: "",
      barangaySlug: initial.preselectedBarangay || "city-wide",
      category: "HEALTH_SERVICES",
      date: todayStr,
      time: "08:00",
      venue: "",
      organizerName: "",
      organizerType: "BARANGAY_LGU",
      description: "",
      posterUrl: "",
      sourceUrl: "",
      isCityWide: false,
    },
  });

  const onSubmit = async (values: CreateEventFormValues) => {
    if (turnstileSiteKey && !turnstileToken) {
      toast.error("Please complete the anti-spam check before submitting.");
      return;
    }

    try {
      await createMutation.mutateAsync(
        withTurnstileToken(toCreateEventPayload(values), turnstileToken)
      );
      setSubmittedTitle(values.title.trim());
      toast.success("Event received and pending review.");
    } catch {
      setTurnstileToken(null);
      turnstileRef.current?.reset();
    }
  };

  const busy = isSubmitting || createMutation.isPending;

  if (submittedTitle) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <Card className="border border-border shadow-none ring-0">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-civic-green">
                <CheckCircle2 className="size-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-0.5">
                <CardTitle className="text-xl font-bold tracking-[-0.02em]">
                  Event received
                </CardTitle>
                <CardDescription>
                  Thank you for submitting “{submittedTitle}”.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Alert>
              <CheckCircle2 />
              <AlertTitle>Pending moderation review</AlertTitle>
              <AlertDescription>
                Your event was received and is pending moderation review before
                it appears publicly on Better Cabanatuan Events. A moderator
                will check the details, then publish it if it is a good fit for
                the community directory.
              </AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter className="flex flex-col gap-3 sm:flex-row">
            <Button asChild className="w-full sm:w-auto">
              <Link to="/">Back to events</Link>
            </Button>
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link to="/events/submit">Submit another event</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/">
            <ArrowLeft data-icon="inline-start" />
            Back to events
          </Link>
        </Button>
      </div>

      <Card className="border border-border shadow-none ring-0">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-brand-hero">
              <CalendarCheck2 className="size-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-xl font-bold tracking-[-0.02em]">
                Submit a community event
              </CardTitle>
              <CardDescription>
                Post a barangay, SK, parish, or city-wide schedule in Cabanatuan
                City. Submissions are reviewed before they appear publicly.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="flex flex-col gap-5">
            {createMutation.isError && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertTitle>Could not submit event</AlertTitle>
                <AlertDescription>
                  {createMutation.error instanceof Error
                    ? createMutation.error.message
                    : "The API did not respond. Check that the NestJS server is running and try again."}
                </AlertDescription>
              </Alert>
            )}

            <FieldGroup className="gap-5">
              <Field data-invalid={Boolean(errors.title)}>
                <FieldLabel htmlFor="event-title">Event title</FieldLabel>
                <Input
                  id="event-title"
                  aria-invalid={Boolean(errors.title)}
                  placeholder="Free medical mission and blood pressure check"
                  {...register("title")}
                />
                <FieldError errors={[errors.title]} />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={Boolean(errors.barangaySlug)}>
                  <FieldLabel htmlFor="event-barangay">Barangay</FieldLabel>
                  <NativeSelect
                    id="event-barangay"
                    className="w-full"
                    aria-invalid={Boolean(errors.barangaySlug)}
                    {...register("barangaySlug")}
                  >
                    <NativeSelectOption value="city-wide">
                      City-wide (all 89 barangays)
                    </NativeSelectOption>
                    {barangays.map((b) => (
                      <NativeSelectOption key={b.slug} value={b.slug}>
                        Brgy. {b.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <FieldError errors={[errors.barangaySlug]} />
                </Field>

                <Field data-invalid={Boolean(errors.category)}>
                  <FieldLabel htmlFor="event-category">Category</FieldLabel>
                  <NativeSelect
                    id="event-category"
                    className="w-full"
                    aria-invalid={Boolean(errors.category)}
                    {...register("category")}
                  >
                    {Object.entries(CATEGORY_META).map(([key, meta]) => (
                      <NativeSelectOption key={key} value={key}>
                        {meta.label}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <FieldError errors={[errors.category]} />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={Boolean(errors.date)}>
                  <FieldLabel htmlFor="event-date">Date</FieldLabel>
                  <Input
                    id="event-date"
                    type="date"
                    aria-invalid={Boolean(errors.date)}
                    {...register("date")}
                  />
                  <FieldError errors={[errors.date]} />
                </Field>

                <Field data-invalid={Boolean(errors.time)}>
                  <FieldLabel htmlFor="event-time">Start time</FieldLabel>
                  <Input
                    id="event-time"
                    type="time"
                    aria-invalid={Boolean(errors.time)}
                    {...register("time")}
                  />
                  <FieldError errors={[errors.time]} />
                </Field>
              </div>

              <Field data-invalid={Boolean(errors.venue)}>
                <FieldLabel htmlFor="event-venue">
                  Venue or landmark
                </FieldLabel>
                <Input
                  id="event-venue"
                  aria-invalid={Boolean(errors.venue)}
                  placeholder="Sumacab Este Covered Court"
                  {...register("venue")}
                />
                <FieldError errors={[errors.venue]} />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={Boolean(errors.organizerName)}>
                  <FieldLabel htmlFor="event-organizer">
                    Organizer name
                  </FieldLabel>
                  <Input
                    id="event-organizer"
                    aria-invalid={Boolean(errors.organizerName)}
                    placeholder="Barangay Council of Sumacab Este"
                    {...register("organizerName")}
                  />
                  <FieldError errors={[errors.organizerName]} />
                </Field>

                <Field>
                  <FieldLabel htmlFor="event-organizer-type">
                    Organizer type
                  </FieldLabel>
                  <NativeSelect
                    id="event-organizer-type"
                    className="w-full"
                    {...register("organizerType")}
                  >
                    {Object.entries(ORGANIZER_BADGE).map(([key, meta]) => (
                      <NativeSelectOption key={key} value={key}>
                        {meta.label}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
              </div>

              <Field data-invalid={Boolean(errors.description)}>
                <FieldLabel htmlFor="event-description">
                  Details and requirements
                </FieldLabel>
                <Textarea
                  id="event-description"
                  rows={4}
                  aria-invalid={Boolean(errors.description)}
                  placeholder="List who can join, requirements to bring such as a valid ID or barangay clearance, and the program schedule."
                  {...register("description")}
                />
                <FieldError errors={[errors.description]} />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={Boolean(errors.posterUrl)}>
                  <FieldLabel htmlFor="event-poster">
                    Poster image link (optional)
                  </FieldLabel>
                  <Input
                    id="event-poster"
                    type="url"
                    aria-invalid={Boolean(errors.posterUrl)}
                    placeholder="https://..."
                    {...register("posterUrl")}
                  />
                  <FieldError errors={[errors.posterUrl]} />
                </Field>

                <Field data-invalid={Boolean(errors.sourceUrl)}>
                  <FieldLabel htmlFor="event-source">
                    Facebook or source link (optional)
                  </FieldLabel>
                  <Input
                    id="event-source"
                    type="url"
                    aria-invalid={Boolean(errors.sourceUrl)}
                    placeholder="https://facebook.com/..."
                    {...register("sourceUrl")}
                  />
                  <FieldError errors={[errors.sourceUrl]} />
                </Field>
              </div>

              <Controller
                name="isCityWide"
                control={control}
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <Checkbox
                      id="event-citywide"
                      checked={field.value}
                      onCheckedChange={(checked) =>
                        field.onChange(Boolean(checked))
                      }
                    />
                    <FieldLabel
                      htmlFor="event-citywide"
                      className="font-normal text-muted-foreground"
                    >
                      Open to residents of all 89 barangays
                    </FieldLabel>
                  </Field>
                )}
              />

              {turnstileSiteKey ? (
                <TurnstileWidget
                  ref={turnstileRef}
                  siteKey={turnstileSiteKey}
                  onToken={handleTurnstileToken}
                />
              ) : (
                <p className="text-xs text-muted-foreground">
                  Anti-spam verification is skipped in local development until
                  Turnstile keys are configured.
                </p>
              )}
            </FieldGroup>
          </CardContent>

          <CardFooter className="pt-6">
            <Button type="submit" size="lg" disabled={busy} className="w-full">
              {busy && <Spinner data-icon="inline-start" />}
              {busy ? "Submitting event..." : "Submit for review"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
