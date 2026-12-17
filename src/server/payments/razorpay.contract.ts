import { expect, it, vi } from "vitest";
import { paymentGateway } from "./payment-gateway.ts";

it("creates an order on Razorpay's test API that isn't paid yet", async () => {
  vi.stubEnv("PAYMENT_GATEWAY", "");
  const gateway = paymentGateway();

  const { orderId } = await gateway.createOrder(100);

  expect(orderId).toMatch(/^order_/);
  expect(await gateway.isPaid(orderId)).toBe(false);
});
