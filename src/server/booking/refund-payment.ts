import { setTimeout } from "node:timers/promises";
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { payments } from "../db/schema.ts";
import { errorCode } from "../error-code.ts";
import type { PaymentGateway } from "../payments/gateway.ts";

const REFUND_TIMEOUT_MS = 15 * 1000;
const HOPELESS_CODES = ["400", "no-captured-payment", "refund-failed"];

async function refundInTime(gateway: PaymentGateway, orderId: string) {
  const tooSlow = setTimeout(REFUND_TIMEOUT_MS, null, { ref: false });
  const refund = await Promise.race([gateway.refund(orderId), tooSlow]);
  if (!refund) {
    throw new Error("The refund took too long", {
      cause: { code: "refund-timeout" },
    });
  }
  return refund;
}

export async function refundPayment(
  db: NodePgDatabase<typeof schema>,
  gateway: PaymentGateway,
  orderId: string,
): Promise<
  { status: "refunded" } | { status: "refund-due"; canRetry: boolean }
> {
  try {
    await db.transaction(async (tx) => {
      const [payment] = await tx
        .select({ refundId: payments.refundId })
        .from(payments)
        .where(eq(payments.orderId, orderId))
        .for("update");
      if (!payment || payment.refundId) return;
      const { refundId } = await refundInTime(gateway, orderId);
      await tx
        .update(payments)
        .set({ refundId })
        .where(eq(payments.orderId, orderId));
    });
    return { status: "refunded" };
  } catch (error) {
    const code = errorCode(error);
    console.error("A refund is still due:", code, orderId);
    return { status: "refund-due", canRetry: !HOPELESS_CODES.includes(code) };
  }
}
