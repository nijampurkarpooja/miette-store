import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { bookings, holds, payments, sessions } from "../db/schema.ts";
import { createBookingReference } from "./booking-reference.ts";

const REFERENCE_TRIES = 5;

export type ConfirmBookingResult =
  { status: "booked"; bookingId: string } | { status: "hold-ended" };

export async function confirmBooking(
  db: NodePgDatabase<typeof schema>,
  payment: { holdId: string; orderId: string; amountInPaise: number },
  clock: () => Date,
): Promise<ConfirmBookingResult> {
  const { holdId, orderId, amountInPaise } = payment;
  return db.transaction(async (tx) => {
    await tx
      .select({ id: sessions.id })
      .from(sessions)
      .innerJoin(holds, eq(holds.sessionId, sessions.id))
      .where(eq(holds.id, holdId))
      .for("update", { of: sessions });

    const [hold] = await tx
      .select({ expiresAt: holds.expiresAt, bookingId: bookings.id })
      .from(holds)
      .leftJoin(bookings, eq(bookings.holdId, holds.id))
      .where(eq(holds.id, holdId));
    if (!hold) return { status: "hold-ended" };
    if (hold.bookingId) return { status: "booked", bookingId: hold.bookingId };
    if (hold.expiresAt <= clock()) return { status: "hold-ended" };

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
