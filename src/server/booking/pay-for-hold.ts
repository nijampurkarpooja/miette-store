import { and, eq, isNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { holds } from "../db/schema.ts";
import type { PaymentGateway } from "../payments/gateway.ts";
import { findHold, holdAmountInPaise } from "./find-hold.ts";
import { holdStatus } from "./seat-ledger.ts";
import { type ConfirmBookingResult, confirmBooking } from "./settle-hold.ts";

const CHECKOUT_CLOSE_MARGIN_MS = 30 * 1000;

async function claimOrder(
  db: NodePgDatabase<typeof schema>,
  holdId: string,
  orderId: string,
): Promise<string> {
  const [claimed] = await db
    .update(holds)
    .set({ orderId })
    .where(and(eq(holds.id, holdId), isNull(holds.orderId)))
    .returning({ id: holds.id });
  if (claimed) return orderId;
  const [hold] = await db
    .select({ orderId: holds.orderId })
    .from(holds)
    .where(eq(holds.id, holdId));
  if (!hold?.orderId) throw new Error("The Hold has no order");
  return hold.orderId;
}

export type PayRules = {
  clock: () => Date;
  isWithinBookingLimit: () => Promise<boolean>;
  isWithinPayCheckLimit: () => Promise<boolean>;
};

export async function payForHold(
  db: NodePgDatabase<typeof schema>,
  gateway: PaymentGateway,
  holdId: string,
  { clock, isWithinBookingLimit, isWithinPayCheckLimit }: PayRules,
): Promise<
  | ConfirmBookingResult
  | { status: "too-many-tries" }
  | { status: "hold-ending" }
  | {
      status: "pay";
      orderId: string;
      amountInPaise: number;
      secondsLeft: number;
    }
> {
  const hold = await findHold(db, holdId);
  if (!hold) return { status: "hold-ended" };
  if (hold.bookingId) return { status: "booked", bookingId: hold.bookingId };
  const isEnded = holdStatus(hold, clock()) === "ended";
  if (isEnded && !hold.orderId) return { status: "hold-ended" };

  const amountInPaise = holdAmountInPaise(hold);
  let { orderId } = hold;
  if (!orderId) {
    if (!(await isWithinBookingLimit())) return { status: "too-many-tries" };
    const order = await gateway.createOrder(amountInPaise);
    orderId = await claimOrder(db, holdId, order.orderId);
  }
  if (!(await isWithinPayCheckLimit())) return { status: "too-many-tries" };
  if (await gateway.isPaid(orderId)) {
    const payment = { holdId, orderId, amountInPaise };
    return confirmBooking(db, gateway, payment, clock);
  }
  if (isEnded) return { status: "hold-ended" };

  const secondsLeft = Math.floor(
    (hold.expiresAt.getTime() - CHECKOUT_CLOSE_MARGIN_MS - clock().getTime()) /
      1000,
  );
  if (secondsLeft <= 0) return { status: "hold-ending" };
  return { status: "pay", orderId, amountInPaise, secondsLeft };
}
