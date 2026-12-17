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
    isCheckoutSignature: (orderId, paymentId, signature) =>
      isSignedWith(keySecret, `${orderId}|${paymentId}`, signature),
  };
}
