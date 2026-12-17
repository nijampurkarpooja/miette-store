import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  MAX_SEATS_PER_EMAIL,
  MAX_SEATS_PER_HOLD,
} from "../../lib/booking-form.ts";
import type * as schema from "../db/schema.ts";
import { holds, sessions } from "../db/schema.ts";
import { seatsLeft } from "./availability.ts";
import { takenSeatsBySession } from "./taken-seats.ts";

export const HOLD_DURATION_MS = 10 * 60 * 1000;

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

    const takenWithEmail = await takenSeatsBySession(
      tx,
      [sessionId],
      now,
      email,
    );
    if ((takenWithEmail.get(sessionId) ?? 0) + seats > MAX_SEATS_PER_EMAIL) {
      return { status: "seat-limit" };
    }

    const left = (await seatsLeft(tx, sessionId, now)) ?? 0;
    if (seats > left) return { status: "not-enough-seats", seatsLeft: left };

    const expiresAt = new Date(now.getTime() + HOLD_DURATION_MS);
    const [hold] = await tx
      .insert(holds)
      .values({ sessionId, seats, name, email, phone, expiresAt })
      .returning({ id: holds.id });
    return { status: "placed", holdId: hold.id, expiresAt };
  });
}
