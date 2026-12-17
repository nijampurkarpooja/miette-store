import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { paymentGateway } from "./payment-gateway.ts";
import { pretendGateway } from "./pretend-gateway.ts";

afterEach(() => vi.unstubAllEnvs());

function useKeys(keyId: string, keySecret: string) {
  vi.stubEnv("PAYMENT_GATEWAY", "");
  vi.stubEnv("RAZORPAY_KEY_ID", keyId);
  vi.stubEnv("RAZORPAY_KEY_SECRET", keySecret);
}

describe("paymentGateway", () => {
  it("uses the pretend gateway when asked to on a local database", () => {
    vi.stubEnv("PAYMENT_GATEWAY", "pretend");
    vi.stubEnv("DATABASE_URL", "postgres://u:p@localhost:5433/miette");
    expect(paymentGateway()).toBe(pretendGateway);
  });

  it.each([
    "postgres://u:p@db.example.com/miette",
    "postgres://u:p@localhost/miette?host=db.example.com",
  ])("ignores the request for it on %s", (databaseUrl) => {
    useKeys("", "");
    vi.stubEnv("PAYMENT_GATEWAY", "pretend");
    vi.stubEnv("DATABASE_URL", databaseUrl);
    expect(paymentGateway).toThrow("Razorpay test keys are not set");
  });

  it.each([
    ["", ""],
    ["rzp_test_key", ""],
    ["rzp_live_key", "secret"],
  ])("refuses key id %j with secret %j", (keyId, keySecret) => {
    useKeys(keyId, keySecret);
    expect(paymentGateway).toThrow("Razorpay test keys are not set");
  });

  it("accepts only Razorpay's signature for that order and payment", () => {
    useKeys("rzp_test_key", "secret");
    const gateway = paymentGateway();
    const signature = createHmac("sha256", "secret")
      .update("order_1|pay_1")
      .digest("hex");

    expect(gateway.isCheckoutSignature("order_1", "pay_1", signature)).toBe(
      true,
    );
    expect(gateway.isCheckoutSignature("order_2", "pay_1", signature)).toBe(
      false,
    );
    expect(gateway.isCheckoutSignature("order_1", "pay_1", "")).toBe(false);
  });
});
