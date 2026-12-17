import { randomUUID } from "node:crypto";
import type { PaymentGateway } from "./gateway.ts";

export const pretendGateway: PaymentGateway = {
  checkoutKeyId: "pretend",
  createOrder: async () => ({ orderId: `pretend_${randomUUID()}` }),
  isPaid: async () => true,
  isCheckoutSignature: () => false,
};
