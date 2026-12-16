import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { SessionStatus } from "../../lib/session-schema.ts";
import { sessions } from "../db/schema.ts";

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
  session: { startsAt: Date; seats: number; offlineSeats: number },
  now: Date,
): number {
  return session.startsAt <= now ? 0 : session.seats - session.offlineSeats;
}

export async function seatsLeft(
  db: NodePgDatabase,
  sessionId: string,
  now: Date,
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
  return seatsAvailable(session, now);
}
