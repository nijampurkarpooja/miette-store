import { and, eq, gt, lte, notExists } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { bookings, holds, payments } from "../db/schema.ts";
import { createBookingReference } from "./booking-reference.ts";
import { findHold } from "./find-hold.ts";
import { lockSessionOfHold } from "./lock-session.ts";
import { holdStatus, seatRefusal } from "./seat-ledger.ts";

const REFERENCE_TRIES = 5;
const CLOCK_SKEW_MARGIN_MS = 60 * 1000;
const ABANDONED_HOLD_RETENTION_MS = 2 * 24 * 60 * 60 * 1000;

export type ConfirmBookingResult =
  { status: "booked"; bookingId: string } | { status: "hold-ended" };

export async function confirmBooking(
  db: NodePgDatabase<typeof schema>,
  payment: { holdId: string; orderId: string; amountInPaise: number },
  clock: () => Date,
): Promise<ConfirmBookingResult> {
  const { holdId, orderId, amountInPaise } = payment;
  return db.transaction(async (tx) => {
    await lockSessionOfHold(tx, holdId);

    const [hold] = await tx
      .select({
        sessionId: holds.sessionId,
        seats: holds.seats,
        email: holds.email,
        expiresAt: holds.expiresAt,
        bookingId: bookings.id,
      })
      .from(holds)
      .leftJoin(bookings, eq(bookings.holdId, holds.id))
      .where(eq(holds.id, holdId));
    if (!hold) return { status: "hold-ended" };
    if (hold.bookingId) return { status: "booked", bookingId: hold.bookingId };
    const now = clock();
    const isLate = holdStatus(hold, now) === "ended";
    if (isLate && (await seatRefusal(tx, hold, now))) {
      return { status: "hold-ended" };
    }

    const [{ paymentId }] = await tx
      .insert(payments)
      .values({ orderId, amountInPaise })
      .returning({ paymentId: payments.id });
    for (let attempt = 0; attempt < REFERENCE_TRIES; attempt++) {
      const [booking] = await tx
        .insert(bookings)
        .values({ holdId, paymentId, reference: createBookingReference() })
        .onConflictDoNothing({ target: bookings.reference })
        .returning({ id: bookings.id });
      if (booking) return { status: "booked", bookingId: booking.id };
    }
    throw new Error("No unused Booking reference found");
  });
}

export async function endHold(
  db: NodePgDatabase<typeof schema>,
  holdId: string,
  clock: () => Date,
): Promise<{ status: "ended" | "booked" }> {
  const hold = await findHold(db, holdId);
  if (!hold) return { status: "ended" };
  const status = holdStatus(hold, clock());
  if (status !== "live") return { status };

  return db.transaction(async (tx) => {
    await lockSessionOfHold(tx, holdId);

    const [booking] = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .where(eq(bookings.holdId, holdId));
    if (booking) return { status: "booked" };

    const now = clock();
    await tx
      .update(holds)
      .set({ expiresAt: new Date(now.getTime() - CLOCK_SKEW_MARGIN_MS) })
      .where(and(eq(holds.id, holdId), gt(holds.expiresAt, now)));
    return { status: "ended" };
  });
}

export async function deleteAbandonedHolds(
  db: NodePgDatabase<typeof schema>,
  now: Date,
): Promise<void> {
  await db
    .delete(holds)
    .where(
      and(
        lte(
          holds.expiresAt,
          new Date(now.getTime() - ABANDONED_HOLD_RETENTION_MS),
        ),
        notExists(
          db
            .select({ id: bookings.id })
            .from(bookings)
            .where(eq(bookings.holdId, holds.id)),
        ),
      ),
    );
}
