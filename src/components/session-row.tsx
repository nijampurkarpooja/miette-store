import type { ReactNode } from "react";
import { formatPrice } from "@/lib/money";
import type { SessionSummary } from "@/lib/session-schema";
import { formatSessionDate, formatSessionTimes } from "@/lib/session-time";

export function SessionRow({
  session,
  heading,
}: {
  session: SessionSummary;
  heading?: ReactNode;
}) {
  const seats =
    session.seatsLeft === 1 ? "1 Seat left" : `${session.seatsLeft} Seats left`;
  return (
    <li className="flex flex-col gap-step-sm border-2 border-primary bg-surface p-step-lg text-primary sm:flex-row sm:items-baseline sm:justify-between sm:gap-step-lg">
      <div className="flex flex-col gap-step-xs">
        {heading}
        <p className="font-bold font-mono text-label-md text-on-secondary-container uppercase">
          <time dateTime={session.startsAt}>
            {formatSessionDate(session.startsAt)}
          </time>
        </p>
        <p className="font-mono text-label-sm">
          {formatSessionTimes(session.startsAt, session.endsAt)}
        </p>
      </div>
      <p className="flex flex-col font-mono text-label-sm sm:items-end">
        <span className="font-bold">
          {formatPrice(session.priceInPaise)} per Seat
        </span>
        <span className="text-on-surface-variant">{seats}</span>
      </p>
    </li>
  );
}
