import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import type { PaymentGateway } from "../payments/gateway.ts";
import {
  type ConfirmBookingResult,
  confirmBooking,
} from "./confirm-booking.ts";
import { findHold } from "./find-hold.ts";

export async function confirmCheckout(
  db: NodePgDatabase<typeof schema>,
  gateway: PaymentGateway,
  checkout: { holdId: string; paymentId: string; signature: string },
  clock: () => Date,
): Promise<ConfirmBookingResult | { status: "not-paid" }> {
  const { holdId, paymentId, signature } = checkout;
  const hold = await findHold(db, holdId);
  if (!hold) return { status: "hold-ended" };
  if (hold.bookingId) return { status: "booked", bookingId: hold.bookingId };
  const { orderId } = hold;
  if (
    !orderId ||
    !gateway.isCheckoutSignature(orderId, paymentId, signature) ||
    !(await gateway.isPaid(orderId))
  ) {
    return { status: "not-paid" };
  }
  const amountInPaise = hold.seats * hold.priceInPaise;
  return confirmBooking(db, { holdId, orderId, amountInPaise }, clock);
}
