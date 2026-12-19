import { and, eq, gt, inArray, isNotNull, or, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { MAX_SEATS_PER_EMAIL } from "../../lib/booking-form.ts";
import type { SessionStatus } from "../../lib/session-schema.ts";
import { bookings, holds, sessions } from "../db/schema.ts";

const WAITLIST_CLOSES_BEFORE_START_MS = 12 * 60 * 60 * 1000;

type SessionSeats = {
  capacity: number;
  seatsLeft: number;
  status: SessionStatus;
};

export type SeatRefusal =
  | { status: "unknown-session" }
  | { status: "seat-limit" }
  | {
      status: "not-enough-seats";
      seatsLeft: number;
      sessionStatus: SessionStatus;
    };

export function holdStatus(
  hold: { bookingId: string | null; expiresAt: Date },
  now: Date,
): "booked" | "ended" | "live" {
  if (hold.bookingId) return "booked";
  return hold.expiresAt <= now ? "ended" : "live";
}

function occupiesSeats(now: Date) {
  return or(isNotNull(bookings.id), gt(holds.expiresAt, now));
}

async function takenSeatsBySession<TSchema extends Record<string, unknown>>(
  db: NodePgDatabase<TSchema>,
  sessionIds: string[],
  now: Date,
  email?: string,
): Promise<Map<string, number>> {
  const rows = await db
    .select({
      sessionId: holds.sessionId,
      taken: sql<number>`sum(${holds.seats})::int`,
    })
    .from(holds)
    .leftJoin(bookings, eq(bookings.holdId, holds.id))
    .where(
      and(
        inArray(holds.sessionId, sessionIds),
        occupiesSeats(now),
        email === undefined
          ? undefined
          : sql`lower(${holds.email}) = lower(${email})`,
      ),
    )
    .groupBy(holds.sessionId);
  return new Map(rows.map((row) => [row.sessionId, row.taken]));
}

function statusOf(startsAt: Date, seatsLeft: number, now: Date): SessionStatus {
  if (seatsLeft > 0) return "available";
  const untilStart = startsAt.getTime() - now.getTime();
  return untilStart > WAITLIST_CLOSES_BEFORE_START_MS ? "waitlist" : "full";
}

export async function seatsBySession<TSchema extends Record<string, unknown>>(
  db: NodePgDatabase<TSchema>,
  sessionIds: string[],
  now: Date,
): Promise<Map<string, SessionSeats>> {
  if (sessionIds.length === 0) return new Map();
  const rows = await db
    .select({
      id: sessions.id,
      startsAt: sessions.startsAt,
      seats: sessions.seats,
      offlineSeats: sessions.offlineSeats,
    })
    .from(sessions)
    .where(inArray(sessions.id, sessionIds));
  const taken = await takenSeatsBySession(db, sessionIds, now);
  return new Map(
    rows.map(({ id, startsAt, seats, offlineSeats }) => {
      const capacity = Math.max(0, seats - (taken.get(id) ?? 0));
      const seatsLeft =
        startsAt <= now ? 0 : Math.max(0, capacity - offlineSeats);
      return [
        id,
        { capacity, seatsLeft, status: statusOf(startsAt, seatsLeft, now) },
      ];
    }),
  );
}

export async function seatsOf<TSchema extends Record<string, unknown>>(
  db: NodePgDatabase<TSchema>,
  sessionId: string,
  now: Date,
): Promise<SessionSeats | null> {
  const seats = await seatsBySession(db, [sessionId], now);
  return seats.get(sessionId) ?? null;
}

export async function seatsTakenByEmail<
  TSchema extends Record<string, unknown>,
>(
  db: NodePgDatabase<TSchema>,
  sessionId: string,
  email: string,
  now: Date,
): Promise<number> {
  const taken = await takenSeatsBySession(db, [sessionId], now, email);
  return taken.get(sessionId) ?? 0;
}

export async function seatRefusal<TSchema extends Record<string, unknown>>(
  db: NodePgDatabase<TSchema>,
  wanted: { sessionId: string; seats: number; email: string },
  now: Date,
): Promise<SeatRefusal | null> {
  const { sessionId, seats, email } = wanted;
  const current = await seatsOf(db, sessionId, now);
  if (!current) return { status: "unknown-session" };

  const heldByEmail = await seatsTakenByEmail(db, sessionId, email, now);
  if (heldByEmail + seats > MAX_SEATS_PER_EMAIL) {
    return { status: "seat-limit" };
  }

  if (seats > current.seatsLeft) {
    return {
      status: "not-enough-seats",
      seatsLeft: current.seatsLeft,
      sessionStatus: current.status,
    };
  }
  return null;
}
