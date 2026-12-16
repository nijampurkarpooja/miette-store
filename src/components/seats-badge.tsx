import { type SessionStatus, seatsLabel } from "@/lib/session-schema";

const tones: Record<SessionStatus, string> = {
  available: "border-primary bg-tertiary-container text-primary",
  waitlist: "border-on-primary bg-secondary text-on-secondary",
  full: "border-on-primary bg-primary text-on-primary",
};

export function SeatsBadge({
  session,
}: {
  session: { seatsLeft: number; status: SessionStatus };
}) {
  return (
    <span
      className={`border px-3 py-1 font-bold font-mono text-label-sm uppercase ${tones[session.status]}`}
    >
      {seatsLabel(session)}
    </span>
  );
}
