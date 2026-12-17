import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import type { PaymentGateway } from "../payments/gateway.ts";
import {
  type ConfirmBookingResult,
  confirmBooking,
} from "./confirm-booking.ts";
import { findHold } from "./find-hold.ts";

export async function payForHold(
  db: NodePgDatabase<typeof schema>,
  gateway: PaymentGateway,
  holdId: string,
  clock: () => Date,
  isWithinBookingLimit: () => Promise<boolean>,
): Promise<
  ConfirmBookingResult | { status: "not-paid" } | { status: "too-many-tries" }
> {
  const hold = await findHold(db, holdId);
  if (!hold) return { status: "hold-ended" };
  if (hold.bookingId) return { status: "booked", bookingId: hold.bookingId };
  if (hold.expiresAt <= clock()) return { status: "hold-ended" };
  if (!(await isWithinBookingLimit())) return { status: "too-many-tries" };

  const amountInPaise = hold.seats * hold.priceInPaise;
  const { orderId } = await gateway.createOrder(amountInPaise);
  if (!(await gateway.isPaid(orderId))) return { status: "not-paid" };
  return confirmBooking(db, { holdId, orderId, amountInPaise }, clock);
}
