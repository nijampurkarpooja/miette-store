"use server";

import { z } from "zod";
import { confirmCheckout } from "../booking/confirm-checkout.ts";
import { payForHold } from "../booking/pay-for-hold.ts";
import { clientIp } from "../client-ip.ts";
import { getDb } from "../db/index.ts";
import { errorCode } from "../error-code.ts";
import { paymentGateway } from "../payments/payment-gateway.ts";
import { isWithinHourlyLimit } from "../rate-limit.ts";

const BOOKING_TRIES_PER_IP = 5;
const PAYMENT_CHECKS_PER_IP = 30;

const checkoutSchema = z.object({
  holdId: z.uuid(),
  paymentId: z.string().regex(/^pay_\w{1,40}$/),
  signature: z.string().regex(/^[0-9a-f]{64}$/),
});

export type ConfirmPaymentState =
  | { status: "booked"; bookingId: string }
  | { status: "hold-ended" }
  | { status: "refunded" }
  | { status: "refund-due"; canRetry: boolean }
  | { status: "confirming" }
  | { status: "failed" };

export type PayHoldState =
  | ConfirmPaymentState
  | { status: "too-many-tries" }
  | { status: "hold-ending" }
  | {
      status: "pay";
      keyId: string;
      orderId: string;
      amountInPaise: number;
      secondsLeft: number;
    };

export async function payHold(holdId: string): Promise<PayHoldState> {
  const parsed = z.uuid().safeParse(holdId);
  if (!parsed.success) return { status: "failed" };
  try {
    const db = getDb();
    const gateway = paymentGateway();
    const ip = await clientIp();
    const isWithinLimit = (form: string, limit: number) =>
      isWithinHourlyLimit(db, { form, by: "ip", value: ip, limit }, new Date());
    const result = await payForHold(db, gateway, parsed.data, {
      clock: () => new Date(),
      isWithinBookingLimit: () => isWithinLimit("pay", BOOKING_TRIES_PER_IP),
      isWithinPayCheckLimit: () =>
        isWithinLimit("pay-check", PAYMENT_CHECKS_PER_IP),
    });
    return result.status === "pay"
      ? { ...result, keyId: gateway.checkoutKeyId }
      : result;
  } catch (error) {
    console.error("Paying for a Hold failed:", errorCode(error));
    return { status: "failed" };
  }
}

export async function confirmHoldPayment(
  holdId: string,
  paymentId: string,
  signature: string,
): Promise<ConfirmPaymentState> {
  const parsed = checkoutSchema.safeParse({ holdId, paymentId, signature });
  if (!parsed.success) return { status: "failed" };
  try {
    const result = await confirmCheckout(
      getDb(),
      paymentGateway(),
      parsed.data,
      () => new Date(),
    );
    return result.status === "not-paid" ? { status: "failed" } : result;
  } catch (error) {
    console.error("Confirming a payment failed:", errorCode(error));
    return { status: "failed" };
  }
}
