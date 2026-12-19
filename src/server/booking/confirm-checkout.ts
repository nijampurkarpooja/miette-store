import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import type { PaymentGateway } from "../payments/gateway.ts";
import { findHold, holdAmountInPaise } from "./find-hold.ts";
import { type ConfirmBookingResult, confirmBooking } from "./settle-hold.ts";

export async function confirmCheckout(
  db: NodePgDatabase<typeof schema>,
  gateway: PaymentGateway,
  checkout: { holdId: string; paymentId: string; signature: string },
  clock: () => Date,
): Promise<
  ConfirmBookingResult | { status: "not-paid" } | { status: "confirming" }
> {
  const { holdId, paymentId, signature } = checkout;
  const hold = await findHold(db, holdId);
  if (!hold) return { status: "hold-ended" };
  if (hold.bookingId) return { status: "booked", bookingId: hold.bookingId };
  const { orderId } = hold;
  if (!orderId || !gateway.isCheckoutSignature(orderId, paymentId, signature)) {
    return { status: "not-paid" };
  }
  if (!(await gateway.isPaid(orderId))) return { status: "confirming" };
  const amountInPaise = holdAmountInPaise(hold);
  const payment = { holdId, orderId, amountInPaise };
  return confirmBooking(db, gateway, payment, clock);
}
