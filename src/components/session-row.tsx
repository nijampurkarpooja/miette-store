import { SeatsBadge } from "@/components/seats-badge";
import { formatPrice } from "@/lib/money";
import type { SessionSummary } from "@/lib/session-schema";
import { formatSessionDate, formatSessionTimes } from "@/lib/session-time";

export function SessionRow({ session }: { session: SessionSummary }) {
  return (
    <li className="flex flex-col gap-step-sm border-2 border-primary bg-surface p-step-lg text-primary sm:flex-row sm:items-baseline sm:justify-between sm:gap-step-lg">
      <div className="flex flex-col gap-step-xs">
        <p className="font-bold font-mono text-label-md text-on-secondary-container uppercase">
          <time dateTime={session.startsAt}>
            {formatSessionDate(session.startsAt)}
          </time>
        </p>
        <p className="font-mono text-label-sm">
          {formatSessionTimes(session.startsAt, session.endsAt)}
        </p>
      </div>
      <p className="flex flex-col gap-step-xs font-mono text-label-sm max-sm:items-start sm:items-end">
        <span className="font-bold">
          {formatPrice(session.priceInPaise)} per Seat
        </span>
        <SeatsBadge session={session} />
      </p>
    </li>
  );
}
