import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { sessions } from "../db/schema.ts";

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
