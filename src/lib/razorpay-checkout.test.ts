import { afterEach, describe, expect, it, vi } from "vitest";
import { openCheckout } from "./razorpay-checkout.ts";

type Options = Record<string, unknown> & {
  handler: (response: Record<string, string>) => void;
  modal: { ondismiss: () => void };
};

afterEach(() => vi.unstubAllGlobals());

function checkoutThat(onOpen: (options: Options) => void) {
  const opened = vi.fn(onOpen);
  vi.stubGlobal("window", {
    Razorpay: class {
      constructor(private options: Options) {}
      open() {
        opened(this.options);
      }
    },
  });
  return opened;
}

const order = {
  keyId: "rzp_test_key",
  orderId: "order_1",
  amountInPaise: 120000,
  secondsLeft: 570,
  name: "Miette",
};

describe("openCheckout", () => {
  it("opens the order and returns the signed payment", async () => {
    const opened = checkoutThat((options) =>
      options.handler({
        razorpay_payment_id: "pay_1",
        razorpay_signature: "signed",
      }),
    );

    expect(await openCheckout(order)).toEqual({
      paymentId: "pay_1",
      signature: "signed",
    });
    expect(opened.mock.calls[0][0]).toMatchObject({
      key: "rzp_test_key",
      order_id: "order_1",
      amount: 120000,
      currency: "INR",
      timeout: 570,
    });
  });

  it("returns nothing when the Guest closes it", async () => {
    checkoutThat((options) => options.modal.ondismiss());

    expect(await openCheckout(order)).toBeNull();
  });
});
