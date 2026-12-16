import { and, eq, gt, notExists, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  MAX_SEATS_PER_EMAIL,
  MAX_SEATS_PER_HOLD,
} from "../../lib/booking-form.ts";
import type * as schema from "../db/schema.ts";
import { bookings, holds, sessions } from "../db/schema.ts";
import { seatsLeft } from "./availability.ts";
import { isHeldWith } from "./taken-seats.ts";

export const HOLD_DURATION_MS = 10 * 60 * 1000;
const CLOCK_SKEW_MARGIN_MS = 60 * 1000;

export type PlaceHoldInput = {
  sessionId: string;
  seats: number;
  name: string;
  email: string;
  phone: string | null;
};

export type PlaceHoldResult =
  | { status: "placed"; holdId: string; expiresAt: Date }
  | { status: "not-enough-seats"; seatsLeft: number }
  | { status: "seat-limit" }
  | { status: "unknown-session" };

export async function placeHold(
  db: NodePgDatabase<typeof schema>,
  { sessionId, seats, name, email, phone }: PlaceHoldInput,
  now: Date,
): Promise<PlaceHoldResult> {
  if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS_PER_HOLD) {
    throw new RangeError(
      `Seats must be a whole number from 1 to ${MAX_SEATS_PER_HOLD}`,
    );
  }
  return db.transaction(async (tx) => {
    const [session] = await tx
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.id, sessionId))
      .for("update");
    if (!session) return { status: "unknown-session" };

    const left = (await seatsLeft(tx, sessionId, now, email)) ?? 0;
    if (seats > left) return { status: "not-enough-seats", seatsLeft: left };

    const [{ booked }] = await tx
      .select({ booked: sql<number>`coalesce(sum(${holds.seats}), 0)::int` })
      .from(holds)
      .innerJoin(bookings, eq(bookings.holdId, holds.id))
      .where(and(eq(holds.sessionId, sessionId), isHeldWith(email)));
    if (booked + seats > MAX_SEATS_PER_EMAIL) return { status: "seat-limit" };

    await tx
      .update(holds)
      .set({ expiresAt: new Date(now.getTime() - CLOCK_SKEW_MARGIN_MS) })
      .where(
        and(
          eq(holds.sessionId, sessionId),
          isHeldWith(email),
          gt(holds.expiresAt, now),
          notExists(
            tx
              .select({ id: bookings.id })
              .from(bookings)
              .where(eq(bookings.holdId, holds.id)),
          ),
        ),
      );

    const expiresAt = new Date(now.getTime() + HOLD_DURATION_MS);
    const [hold] = await tx
      .insert(holds)
      .values({ sessionId, seats, name, email, phone, expiresAt })
      .returning({ id: holds.id });
    return { status: "placed", holdId: hold.id, expiresAt };
  });
}
