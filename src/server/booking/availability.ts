import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { SessionStatus } from "../../lib/session-schema.ts";
import { sessions } from "../db/schema.ts";
import { takenSeatsBySession } from "./taken-seats.ts";

const WAITLIST_CLOSES_BEFORE_START_MS = 12 * 60 * 60 * 1000;

export function sessionStatus(
  session: { startsAt: Date; seatsLeft: number },
  now: Date,
): SessionStatus {
  if (session.seatsLeft > 0) return "available";
  const untilStart = session.startsAt.getTime() - now.getTime();
  return untilStart > WAITLIST_CLOSES_BEFORE_START_MS ? "waitlist" : "full";
}

export function seatsAvailable(
  session: {
    startsAt: Date;
    seats: number;
    offlineSeats: number;
    takenSeats: number;
  },
  now: Date,
): number {
  if (session.startsAt <= now) return 0;
  return Math.max(0, session.seats - session.offlineSeats - session.takenSeats);
}

export async function seatsLeft<TSchema extends Record<string, unknown>>(
  db: NodePgDatabase<TSchema>,
  sessionId: string,
  now: Date,
  ignoreUnpaidHoldsOf?: string,
): Promise<number | null> {
  const [session] = await db
    .select({
      startsAt: sessions.startsAt,
      seats: sessions.seats,
      offlineSeats: sessions.offlineSeats,
    })
    .from(sessions)
    .where(eq(sessions.id, sessionId));
  if (!session) return null;
  const taken = await takenSeatsBySession(
    db,
    [sessionId],
    now,
    ignoreUnpaidHoldsOf,
  );
  return seatsAvailable(
    { ...session, takenSeats: taken.get(sessionId) ?? 0 },
    now,
  );
}
