import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { ArrowIcon } from "@/components/icons";
import { QuietShell } from "@/components/quiet-shell";
import { formatPrice } from "@/lib/money";
import { formatSessionDate, formatSessionTimes } from "@/lib/session-time";
import { store } from "@/lib/site";
import { findBooking } from "@/server/booking/find-booking";
import { getDb } from "@/server/db";

export const instant = false;

export const metadata: Metadata = {
  title: "Your Booking · Miette",
  robots: { index: false, follow: false },
};

const label = "font-mono text-label-sm uppercase";
const row = "flex items-baseline justify-between gap-step-md";

function ConfirmedStamp() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 56 56"
      fill="none"
      strokeWidth="1.8"
      className="size-14 shrink-0"
    >
      <circle
        cx="29.5"
        cy="29.5"
        r="21"
        strokeDasharray="4 3"
        className="stroke-tertiary-container"
      />
      <circle cx="27" cy="27" r="21" className="stroke-primary" />
      <circle cx="27" cy="27" r="14" className="stroke-secondary" />
      <path
        d="m21 27.5 4 4 8.5-9"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary"
      />
    </svg>
  );
}

export default async function BookingPage({
  params,
}: PageProps<"/booking/[id]">) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const booking = await findBooking(getDb(), id);
  if (!booking) notFound();

  const startsAt = booking.startsAt.toISOString();

  return (
    <QuietShell>
      <section
        aria-labelledby="booking-heading"
        className="mx-auto w-full max-w-[35.75rem] px-step-md py-step-lg lg:py-step-2xl"
      >
        <div className="ink-shadow-tertiary-container flex flex-col gap-step-md border-2 border-primary bg-surface-container-lowest p-step-lg sm:p-step-xl">
          <div className="flex items-start justify-between gap-step-md">
            <div className="flex flex-col items-start gap-step-md">
              <p
                className={`${label} border border-primary bg-tertiary-container px-2.5 py-0.5 font-bold`}
              >
                Booking confirmed
              </p>
              <h1
                id="booking-heading"
                className="text-balance font-display text-display-lg-mobile sm:text-headline-lg"
              >
                You're at the table
              </h1>
            </div>
            <ConfirmedStamp />
          </div>
          <div className="flex flex-col gap-step-md text-body-md">
            <dl className="flex flex-col gap-step-md">
              <div
                className={`${row} border-2 border-primary bg-surface-container-low px-step-md py-step-sm`}
              >
                <dt className={`${label} text-on-surface-variant`}>
                  Booking reference
                </dt>
                <dd className="whitespace-nowrap font-bold font-mono text-label-lg">
                  {booking.reference}
                </dd>
              </div>
              <div className="flex flex-col gap-step-xs border-2 border-primary bg-tertiary-container/45 p-step-md">
                <dt className={`${label} font-bold`}>When</dt>
                <dd className="font-display text-headline-sm sm:text-headline-md">
                  <time dateTime={startsAt} className="block">
                    {formatSessionDate(startsAt)}
                  </time>
                  {formatSessionTimes(startsAt, booking.endsAt.toISOString())}
                </dd>
              </div>
            </dl>
            <dl className="flex flex-col gap-step-xs border-primary border-y-2 border-dashed py-step-md">
              <div
                className={`${row} mb-step-xs border-primary/20 border-b pb-step-sm`}
              >
                <dt className="text-on-surface-variant">Where</dt>
                <dd className="text-right font-bold">{store.address}</dd>
              </div>
              <div className={row}>
                <dt className="text-on-surface-variant">Experience</dt>
                <dd className="text-right font-bold">
                  {booking.experienceTitle}
                </dd>
              </div>
              <div className={row}>
                <dt className="text-on-surface-variant">Seats</dt>
                <dd className="font-medium">
                  {booking.seats === 1 ? "1 Seat" : `${booking.seats} Seats`}
                </dd>
              </div>
              <div className={row}>
                <dt className="text-on-surface-variant">Total paid</dt>
                <dd className="text-right font-bold">
                  {formatPrice(booking.amountInPaise)}{" "}
                  <span className="font-mono font-normal text-label-sm text-on-surface-variant">
                    · Demo payment
                  </span>
                </dd>
              </div>
            </dl>
          </div>
          <div className="text-body-sm text-on-surface-variant">
            <h2 className={`${label} mb-step-sm font-bold text-primary`}>
              Good to know
            </h2>
            <p>
              <Link
                href="/refunds"
                className="py-3 text-primary underline underline-offset-4 hover:text-secondary"
              >
                Cancellation is free up to 48 hours before
              </Link>{" "}
              the Session starts.
            </p>
          </div>
          <Link
            href="/experiences"
            className="inline-flex min-h-12 w-full items-center justify-center gap-step-sm border-2 border-primary bg-primary px-step-xl py-step-md font-bold font-mono text-label-md text-on-primary uppercase transition-colors duration-state-change hover:bg-secondary hover:text-on-secondary"
          >
            See more Experiences
            <ArrowIcon />
          </Link>
        </div>
      </section>
    </QuietShell>
  );
}
