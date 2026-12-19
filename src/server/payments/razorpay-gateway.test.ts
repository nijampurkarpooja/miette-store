import { beforeEach, describe, expect, it, vi } from "vitest";
import { razorpayGateway } from "./razorpay-gateway.ts";

const razorpay = vi.hoisted(() => ({
  orders: { fetchPayments: vi.fn() },
  payments: { refund: vi.fn(), fetchMultipleRefund: vi.fn() },
}));

vi.mock("razorpay", () => ({
  default: class {
    orders = razorpay.orders;
    payments = razorpay.payments;
  },
}));

const gateway = razorpayGateway("rzp_test_key", "secret");

function orderHas(...statuses: string[]) {
  razorpay.orders.fetchPayments.mockResolvedValue({
    items: statuses.map((status, index) => ({
      id: `pay_${index}`,
      amount: 240000,
      status,
    })),
  });
}

describe("refund", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("refunds the captured payment in full", async () => {
    orderHas("failed", "captured");
    razorpay.payments.refund.mockResolvedValue({
      id: "rfnd_1",
      status: "pending",
    });

    expect(await gateway.refund("order_1")).toEqual({ refundId: "rfnd_1" });
    expect(razorpay.payments.refund.mock.calls).toEqual([
      ["pay_1", { amount: 240000 }],
    ]);
  });

  it("finds the refund of a payment that is already refunded", async () => {
    orderHas("refunded");
    razorpay.payments.fetchMultipleRefund.mockResolvedValue({
      items: [{ id: "rfnd_1", status: "processed" }],
    });

    expect(await gateway.refund("order_1")).toEqual({ refundId: "rfnd_1" });
    expect(razorpay.payments.refund).not.toHaveBeenCalled();
  });

  it("does not ask twice while a full refund is still pending", async () => {
    razorpay.orders.fetchPayments.mockResolvedValue({
      items: [{ id: "pay_0", status: "captured", refund_status: "full" }],
    });
    razorpay.payments.fetchMultipleRefund.mockResolvedValue({
      items: [{ id: "rfnd_1", status: "pending" }],
    });

    expect(await gateway.refund("order_1")).toEqual({ refundId: "rfnd_1" });
    expect(razorpay.payments.refund).not.toHaveBeenCalled();
  });

  it("finds the refund when Razorpay rejects a second request for it", async () => {
    razorpay.orders.fetchPayments.mockResolvedValue({
      items: [{ id: "pay_0", status: "captured", amount: 240000 }],
    });
    razorpay.payments.refund.mockRejectedValue({ statusCode: 400 });
    razorpay.payments.fetchMultipleRefund.mockResolvedValue({
      items: [{ id: "rfnd_1", status: "pending" }],
    });

    expect(await gateway.refund("order_1")).toEqual({ refundId: "rfnd_1" });
  });

  it.each([
    ["the order has no captured payment", "failed", "pending"],
    ["Razorpay fails the refund", "captured", "failed"],
  ])("throws when %s", async (_, paymentStatus, refundStatus) => {
    orderHas(paymentStatus);
    razorpay.payments.refund.mockResolvedValue({
      id: "rfnd_1",
      status: refundStatus,
    });

    await expect(gateway.refund("order_1")).rejects.toThrow();
  });
});
