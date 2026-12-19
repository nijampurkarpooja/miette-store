import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { holds, sessions } from "../db/schema.ts";
import type { PaymentGateway } from "../payments/gateway.ts";
import { holdAmountInPaise } from "./find-hold.ts";
import { type ConfirmBookingResult, confirmBooking } from "./settle-hold.ts";

export async function confirmOrder(
  db: NodePgDatabase<typeof schema>,
  gateway: PaymentGateway,
  order: { orderId: string; amountPaidInPaise: number },
  clock: () => Date,
): Promise<
  | ConfirmBookingResult["status"]
  | "refund-stuck"
  | "unknown-order"
  | "wrong-amount"
> {
  const { orderId, amountPaidInPaise } = order;
  const [hold] = await db
    .select({
      holdId: holds.id,
      seats: holds.seats,
      priceInPaise: sessions.priceInPaise,
    })
    .from(holds)
    .innerJoin(sessions, eq(sessions.id, holds.sessionId))
    .where(eq(holds.orderId, orderId));
  if (!hold) return "unknown-order";
  if (amountPaidInPaise !== holdAmountInPaise(hold)) {
    return "wrong-amount";
  }
  const result = await confirmBooking(
    db,
    gateway,
    { holdId: hold.holdId, orderId, amountInPaise: amountPaidInPaise },
    clock,
  );
  if (result.status === "refund-due" && !result.canRetry) return "refund-stuck";
  return result.status;
}
