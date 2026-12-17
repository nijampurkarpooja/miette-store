import type { PaymentGateway } from "./gateway.ts";
import { pretendGateway } from "./pretend-gateway.ts";
import { razorpayGateway } from "./razorpay-gateway.ts";

const LOCAL_DATABASE_HOSTS = ["localhost", "127.0.0.1"];

function usesLocalDatabase(): boolean {
  const url = URL.parse(process.env.DATABASE_URL ?? "");
  return (
    url !== null &&
    url.search === "" &&
    LOCAL_DATABASE_HOSTS.includes(url.hostname)
  );
}

export function paymentGateway(): PaymentGateway {
  if (process.env.PAYMENT_GATEWAY === "pretend" && usesLocalDatabase()) {
    return pretendGateway;
  }
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId?.startsWith("rzp_test_") || !keySecret) {
    throw new Error("Razorpay test keys are not set", {
      cause: { code: "razorpay-test-keys-missing" },
    });
  }
  return razorpayGateway(keyId, keySecret);
}
