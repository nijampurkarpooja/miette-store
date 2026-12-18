import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  MAX_SEATS_PER_EMAIL,
  MAX_SEATS_PER_HOLD,
} from "../../lib/booking-form.ts";
import type { SessionStatus } from "../../lib/session-schema.ts";
import type * as schema from "../db/schema.ts";
import { holds, sessions } from "../db/schema.ts";
import { seatsOf, seatsTakenByEmail } from "./seat-ledger.ts";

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
  | {
      status: "not-enough-seats";
      seatsLeft: number;
      sessionStatus: SessionStatus;
    }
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
    await tx
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.id, sessionId))
      .for("update");
    const current = await seatsOf(tx, sessionId, now);
    if (!current) return { status: "unknown-session" };

    const heldByEmail = await seatsTakenByEmail(tx, sessionId, email, now);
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

    const expiresAt = new Date(now.getTime() + HOLD_DURATION_MS);
    const [hold] = await tx
      .insert(holds)
      .values({ sessionId, seats, name, email, phone, expiresAt })
      .returning({ id: holds.id });
    return { status: "placed", holdId: hold.id, expiresAt };
  });
}
