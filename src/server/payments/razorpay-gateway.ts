import Razorpay from "razorpay";
import type { PaymentGateway } from "./gateway.ts";
import { isSignedWith } from "./signature.ts";

function failed(error: { statusCode?: number }): never {
  throw new Error("Razorpay request failed", {
    cause: { code: error?.statusCode ?? "network" },
  });
}

export function razorpayGateway(
  keyId: string,
  keySecret: string,
): PaymentGateway {
  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
  return {
    checkoutKeyId: keyId,
    async createOrder(amountInPaise) {
      const order = await razorpay.orders
        .create({
          amount: amountInPaise,
          currency: "INR",
          payment: {
            capture: "automatic",
            capture_options: {
              automatic_expiry_period: 12,
              manual_expiry_period: 12,
              refund_speed: "normal",
            },
          },
        })
        .catch(failed);
      return { orderId: order.id };
    },
    async isPaid(orderId) {
      const order = await razorpay.orders.fetch(orderId).catch(failed);
      return order.status === "paid";
    },
    async refund(orderId) {
      const { items } = await razorpay.orders
        .fetchPayments(orderId)
        .catch(failed);
      const unrefunded = items.find(
        ({ status, refund_status }) =>
          status === "captured" && refund_status !== "full",
      );
      const payment =
        unrefunded ??
        items.find(
          ({ status, refund_status }) =>
            status === "refunded" || refund_status === "full",
        );
      if (!payment) {
        throw new Error("The order has no payment to refund", {
          cause: { code: "no-captured-payment" },
        });
      }
      const earlierRefund = async () => {
        const { items } = await razorpay.payments
          .fetchMultipleRefund(payment.id)
          .catch(failed);
        return items.find(({ status }) => status !== "failed");
      };
      const refund = unrefunded
        ? await razorpay.payments
            .refund(payment.id, { amount: Number(payment.amount) })
            .catch(async (error) => (await earlierRefund()) ?? failed(error))
        : await earlierRefund();
      if (!refund || refund.status === "failed") {
        throw new Error("Razorpay did not refund the payment", {
          cause: { code: "refund-failed" },
        });
      }
      return { refundId: refund.id };
    },
    isCheckoutSignature: (orderId, paymentId, signature) =>
      isSignedWith(keySecret, `${orderId}|${paymentId}`, signature),
  };
}
