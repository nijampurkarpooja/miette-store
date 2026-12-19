import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { ChangeHoldButton } from "@/components/change-hold-button";
import { HoldTimer } from "@/components/hold-timer";
import { ArrowIcon, NoticeIcon } from "@/components/icons";
import { PayButton } from "@/components/pay-button";
import { QuietShell } from "@/components/quiet-shell";
import { formatPrice } from "@/lib/money";
import {
  formatSessionDate,
  formatSessionTimes,
  formatTime,
} from "@/lib/session-time";
import { store } from "@/lib/site";
import { findHold } from "@/server/booking/find-hold";
import { getDb } from "@/server/db";

export const instant = false;

export const metadata: Metadata = {
  title: "Your Hold · Miette",
  robots: { index: false, follow: false },
};

function endedNotice(paidInPaise: number | null, refundId: string | null) {
  if (paidInPaise === null) {
    return "This Hold is no longer active. If you already paid and don’t see your Booking, contact us.";
  }
  const amount = formatPrice(paidInPaise);
  const refund = refundId
    ? `We’ve refunded ${amount} to the way you paid. It can take a few days to reach you.`
    : `We still owe you a refund of ${amount}. If it doesn’t reach you in a few days, contact us.`;
  return `Your payment arrived after this Hold ended, and we couldn’t give you the Seats. ${refund}`;
}

const quietLink =
  "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-primary";

export default async function HoldPage({ params }: PageProps<"/hold/[id]">) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const hold = await findHold(getDb(), id);
  if (!hold) notFound();
  if (hold.bookingId) redirect(`/booking/${hold.bookingId}`);

  const remainingMs = hold.expiresAt.getTime() - Date.now();
  const isActive = remainingMs > 0;
  const seats = hold.seats === 1 ? "1 Seat" : `${hold.seats} Seats`;
  const total = formatPrice(hold.seats * hold.priceInPaise);
  const startsAt = hold.startsAt.toISOString();
  const experienceHref = `/experiences/${hold.experienceSlug}`;
  const bookingHref = `${experienceHref}#sessions`;

  return (
    <QuietShell
      aside={
        <Link
          href={experienceHref}
          className={`${quietLink} font-mono text-label-sm text-on-surface-variant uppercase`}
        >
          ← Back to Experience
        </Link>
      }
    >
      <section
        aria-labelledby="hold-heading"
        className="mx-auto w-full max-w-[37rem] px-step-md py-step-xl lg:py-step-2xl"
      >
        <div className="ink-shadow-primary flex flex-col gap-step-lg border-2 border-primary bg-surface-container-lowest p-step-lg sm:p-step-xl">
          <div className="flex flex-col gap-step-xs">
            <p className="font-bold font-mono text-label-sm text-on-secondary-container uppercase">
              Seat Hold
            </p>
            <h1
              id="hold-heading"
              className="text-balance font-display text-display-lg-mobile sm:text-headline-lg"
            >
              {isActive
                ? `We're holding ${seats} for you`
                : "Your Hold has ended"}
            </h1>
          </div>
          {isActive ? (
            <HoldTimer
              remainingMs={remainingMs}
              heldUntil={formatTime(hold.expiresAt.toISOString())}
            />
          ) : (
            <div
              role="alert"
              className="flex flex-col gap-step-md border-2 border-primary bg-surface-container-low p-step-lg"
            >
              <p className="flex items-start gap-step-sm font-medium text-body-md">
                <NoticeIcon />
                {endedNotice(hold.paidInPaise, hold.refundId)}
              </p>
              <Link
                href={bookingHref}
                className="inline-flex min-h-12 items-center justify-center gap-step-sm border-2 border-primary bg-secondary px-step-xl py-step-sm font-bold font-mono text-label-md text-on-secondary uppercase transition-colors duration-state-change hover:bg-primary hover:text-on-primary sm:self-start"
              >
                Try again
                <ArrowIcon />
              </Link>
            </div>
          )}
          <div className="flex flex-col gap-step-sm border-primary border-y-2 border-dashed py-step-md">
            <div className="flex flex-col gap-step-xs border-primary/20 border-b pb-step-sm">
              <h2 className="font-display text-headline-sm">
                {hold.experienceTitle}
              </h2>
              <p className="font-medium text-body-md">
                <time dateTime={startsAt}>{formatSessionDate(startsAt)}</time> ·{" "}
                {formatSessionTimes(startsAt, hold.endsAt.toISOString())}
              </p>
              <p className="text-body-sm text-on-surface-variant">
                {store.address}
              </p>
            </div>
            <dl className="flex flex-col gap-step-xs text-body-md">
              <div className="flex items-center justify-between gap-step-md">
                <dt className="text-on-surface-variant">Seats</dt>
                <dd className="font-medium">{seats}</dd>
              </div>
              <div className="flex items-center justify-between gap-step-md">
                <dt className="text-on-surface-variant">Price per Seat</dt>
                <dd className="font-medium">
                  {formatPrice(hold.priceInPaise)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-step-md border-primary/20 border-t pt-step-xs font-bold">
                <dt>Total including taxes</dt>
                <dd className="font-display text-headline-sm">{total}</dd>
              </div>
            </dl>
          </div>
          {isActive && <PayButton holdId={id} total={total} />}
          <div className="flex flex-col justify-between gap-x-step-sm text-body-sm text-on-surface-variant sm:flex-row sm:items-start">
            <Link href="/refunds" className={`${quietLink} shrink-0`}>
              Free to cancel up to 48 hours before
            </Link>
            {isActive && (
              <ChangeHoldButton holdId={id} bookingHref={bookingHref} />
            )}
          </div>
        </div>
      </section>
    </QuietShell>
  );
}
