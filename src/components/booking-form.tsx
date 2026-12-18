"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { ArrowIcon, NoticeIcon } from "@/components/icons";
import {
  type BookingField,
  type BookingFormState,
  MAX_SEATS_PER_EMAIL,
  MAX_SEATS_PER_HOLD,
} from "@/lib/booking-form";
import { formatPrice } from "@/lib/money";
import {
  type SessionStatus,
  type SessionSummary,
  seatsLabel,
} from "@/lib/session-schema";
import { formatSessionDate, formatSessionTimes } from "@/lib/session-time";
import { holdSeats } from "@/server/actions/hold-seats";

const label = "mb-step-xs block font-mono text-label-sm uppercase";
const control =
  "min-h-11 w-full border-2 border-primary bg-surface-container-lowest px-step-md py-step-sm text-body-md text-primary aria-invalid:border-error";

const CHANGE_HOLD_HINT =
  "If you're holding Seats, change them from your Hold page, or wait up to 10 minutes for the Hold to end.";

function countSeats(seats: number) {
  return seats === 1 ? "1 Seat" : `${seats} Seats`;
}

function describeSession(session: SessionSummary) {
  return `${formatSessionDate(session.startsAt)} · ${formatSessionTimes(session.startsAt, session.endsAt)}`;
}

function alertMessage(
  state: BookingFormState,
  sessionId: string,
  hasAvailable: boolean,
) {
  if (state.status === "too-many-tries") {
    return "Too many tries. Please wait an hour and try again.";
  }
  if (state.status === "failed") {
    return "That didn't go through. Please try again.";
  }
  if (state.status === "seat-limit" && state.sessionId === sessionId) {
    return `You can book up to ${MAX_SEATS_PER_EMAIL} Seats for a Session with one email, including Seats you've booked or are holding. Try fewer Seats, if you can, or another date. ${CHANGE_HOLD_HINT}`;
  }
  if (state.status !== "not-enough-seats" || state.sessionId !== sessionId) {
    return null;
  }
  if (state.seatsLeft === 0) {
    return hasAvailable
      ? `No Seats are left for this Session. Choose another date to continue. ${CHANGE_HOLD_HINT}`
      : `No Seats are left for this Session, and there are no other dates with Seats yet. ${CHANGE_HOLD_HINT}`;
  }
  return state.seatsLeft === 1
    ? "Only 1 Seat is left, so we've changed your choice to 1."
    : `Only ${state.seatsLeft} Seats are left, so we've changed your choice to ${state.seatsLeft}.`;
}

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors) return null;
  return (
    <p
      id={id}
      className="mt-step-sm border-error border-l-4 bg-error-container px-step-sm py-step-xs text-body-sm text-on-error-container"
    >
      {errors[0]}
    </p>
  );
}

export function BookingForm({
  title,
  sessions,
  onSeatsLeft,
}: {
  title: string;
  sessions: SessionSummary[];
  onSeatsLeft: (
    sessionId: string,
    seatsLeft: number,
    status: SessionStatus,
  ) => void;
}) {
  const id = useId();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [chosenId, setChosenId] = useState<string>();
  const [wantedSeats, setWantedSeats] = useState(1);
  const [isNavigating, startNavigation] = useTransition();
  const [state, submit, isPending] = useActionState(
    async (_previous: BookingFormState, formData: FormData) => {
      const result = await holdSeats(formData).catch(
        (): BookingFormState => ({ status: "failed" }),
      );
      if (result.status === "placed") {
        startNavigation(() => router.push(`/hold/${result.holdId}`));
      }
      if (result.status === "not-enough-seats") {
        startTransition(() =>
          onSeatsLeft(result.sessionId, result.seatsLeft, result.sessionStatus),
        );
      }
      return result;
    },
    { status: "idle" },
  );

  useEffect(() => {
    if (state.status !== "invalid") return;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const session =
    sessions.find((candidate) => candidate.id === chosenId) ??
    sessions.find((candidate) => candidate.status === "available") ??
    sessions[0];
  const seatCap = Math.max(1, Math.min(MAX_SEATS_PER_HOLD, session.seatsLeft));
  const seats = Math.min(wantedSeats, seatCap);
  const canHold = session.status === "available";
  const isBusy = isPending || isNavigating;
  const hasAvailable = sessions.some(({ status }) => status === "available");
  const alert = isBusy ? null : alertMessage(state, session.id, hasAvailable);
  const errors = state.status === "invalid" ? state.errors : {};

  function fieldProps(field: BookingField, describedBy?: string) {
    const error = errors[field] && `${id}-${field}-error`;
    return {
      id: `${id}-${field}`,
      name: field,
      "aria-invalid": error ? true : undefined,
      "aria-describedby":
        [error, describedBy].filter(Boolean).join(" ") || undefined,
      className: control,
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy || !canHold) return;
    const formData = new FormData(event.currentTarget);
    setChosenId(session.id);
    startTransition(() => submit(formData));
  }

  return (
    <div className="ink-shadow-inverse-primary flex flex-col gap-step-md border-2 border-on-primary bg-surface p-step-lg text-primary [--focus-ring:var(--color-primary)] lg:p-step-xl">
      <div className="flex flex-wrap items-start justify-between gap-step-sm border-primary border-b-2 border-dashed pb-step-md">
        <div>
          <p className="font-bold font-mono text-label-sm text-on-secondary-container uppercase">
            Book a Seat
          </p>
          <h3 className="font-display text-headline-md">{title}</h3>
          <p className="mt-step-xs font-mono text-label-sm">
            {describeSession(session)}
          </p>
        </div>
        <p className="flex flex-col font-mono text-label-sm uppercase sm:items-end">
          <span className="font-display text-headline-md normal-case">
            {formatPrice(session.priceInPaise)}
          </span>
          <span className="text-on-surface-variant">each</span>
          <span className="font-bold text-on-secondary-container">
            {seatsLabel(session)}
          </span>
        </p>
      </div>
      <form
        ref={form}
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-step-md"
      >
        <div>
          <label htmlFor={`${id}-sessionId`} className={label}>
            Session
          </label>
          <select
            {...fieldProps("sessionId")}
            value={session.id}
            onChange={(event) => setChosenId(event.target.value)}
          >
            {sessions.map((option) => (
              <option
                key={option.id}
                value={option.id}
                disabled={option.status !== "available"}
              >
                {describeSession(option)} ({seatsLabel(option)})
              </option>
            ))}
          </select>
          <FieldError id={`${id}-sessionId-error`} errors={errors.sessionId} />
        </div>
        <div className="grid gap-step-md sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-name`} className={label}>
              Your name
            </label>
            <input
              {...fieldProps("name")}
              type="text"
              required
              maxLength={100}
              autoComplete="name"
            />
            <FieldError id={`${id}-name-error`} errors={errors.name} />
          </div>
          <div>
            <label htmlFor={`${id}-seats`} className={label}>
              Seats
            </label>
            <select
              {...fieldProps("seats")}
              value={seats}
              onChange={(event) => setWantedSeats(Number(event.target.value))}
            >
              {Array.from({ length: seatCap }, (_, index) => index + 1).map(
                (count) => (
                  <option key={count} value={count}>
                    {countSeats(count)} (
                    {formatPrice(count * session.priceInPaise)})
                  </option>
                ),
              )}
            </select>
            <FieldError id={`${id}-seats-error`} errors={errors.seats} />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={label}>
            Email
          </label>
          <input
            {...fieldProps("email")}
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="you@domain.com"
          />
          <FieldError id={`${id}-email-error`} errors={errors.email} />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={label}>
            Phone <span className="text-on-surface-variant">(optional)</span>
          </label>
          <input
            {...fieldProps("phone", `${id}-phone-hint`)}
            type="tel"
            maxLength={20}
            autoComplete="tel"
          />
          <p
            id={`${id}-phone-hint`}
            className="mt-step-xs text-body-sm text-on-surface-variant"
          >
            Only if the Host needs to reach you about changes.
          </p>
          <FieldError id={`${id}-phone-error`} errors={errors.phone} />
        </div>
        <div aria-hidden="true" className="absolute -left-[999rem]">
          <label htmlFor={`${id}-website`}>Leave this empty</label>
          <input
            id={`${id}-website`}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        <div role="alert">
          {alert && (
            <p className="flex items-start gap-step-sm border-2 border-error bg-error-container p-step-sm font-medium text-body-sm text-on-error-container">
              <NoticeIcon />
              {alert}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-step-md">
          <button
            type="submit"
            aria-disabled={isBusy || !canHold}
            className="inline-flex min-h-12 w-full items-center justify-center gap-step-sm border-2 border-primary bg-secondary px-step-xl py-step-sm font-bold font-mono text-label-md text-on-secondary uppercase transition-colors duration-state-change hover:bg-primary hover:text-on-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-65 sm:w-auto"
          >
            {isBusy ? (
              "Holding your Seats…"
            ) : (
              <>
                Hold {countSeats(seats)} ·{" "}
                {formatPrice(seats * session.priceInPaise)}
                <ArrowIcon />
              </>
            )}
          </button>
          <p className="font-medium text-body-sm">
            You'll have 10 minutes to pay.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-step-sm border-primary/40 border-t border-dashed pt-step-sm text-body-sm text-on-surface-variant">
          <p>Free to cancel up to 48 hours before.</p>
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 hover:text-secondary"
          >
            How we look after your details
          </Link>
        </div>
      </form>
    </div>
  );
}
