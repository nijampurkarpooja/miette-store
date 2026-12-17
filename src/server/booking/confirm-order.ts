import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { holds, sessions } from "../db/schema.ts";
import { confirmBooking } from "./confirm-booking.ts";
import { holdAmountInPaise } from "./find-hold.ts";

export async function confirmOrder(
  db: NodePgDatabase<typeof schema>,
  order: { orderId: string; amountPaidInPaise: number },
  clock: () => Date,
): Promise<"booked" | "unknown-order" | "wrong-amount" | "hold-ended"> {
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
  const { status } = await confirmBooking(
    db,
    { holdId: hold.holdId, orderId, amountInPaise: amountPaidInPaise },
    clock,
  );
  return status;
}
