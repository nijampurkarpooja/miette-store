"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  startTransition,
  useActionState,
  useTransition,
} from "react";
import { ArrowIcon, NoticeIcon } from "@/components/icons";
import { openCheckout } from "@/lib/razorpay-checkout";
import {
  confirmHoldPayment,
  type PayHoldState,
  payHold,
} from "@/server/actions/pay-hold";

const alertMessages: Partial<Record<PayHoldState["status"], string>> = {
  failed:
    "We couldn't confirm your payment. Check your connection and try again. If it already went through, we'll show your Booking.",
  "too-many-tries":
    "Too many payment tries from your network. Please wait an hour, then hold your Seats again. If you already paid, contact us.",
  confirming:
    "We're still confirming your payment. Please don't pay again. Reload this page in a minute.",
  "hold-ending":
    "Your Hold is about to end, so there isn't time to pay. You haven't been charged.",
};

async function payThroughCheckout(
  holdId: string,
): Promise<PayHoldState | null> {
  const result = await payHold(holdId);
  if (result.status !== "pay") return result;
  const paid = await openCheckout({ ...result, name: "Miette" });
  if (!paid) return null;
  return confirmHoldPayment(holdId, paid.paymentId, paid.signature);
}

export function PayButton({
  holdId,
  total,
}: {
  holdId: string;
  total: string;
}) {
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();
  const [state, pay, isPending] = useActionState(
    async (): Promise<PayHoldState | null> => {
      const result = await payThroughCheckout(holdId).catch(
        (): PayHoldState => ({ status: "failed" }),
      );
      if (result?.status === "booked") {
        window.location.replace(`/booking/${result.bookingId}`);
      }
      if (
        result?.status === "hold-ended" ||
        result?.status === "refunded" ||
        result?.status === "refund-due"
      ) {
        startNavigation(() => router.refresh());
      }
      return result;
    },
    null,
  );
  const isWorking = isPending || isNavigating;
  const isBusy =
    isWorking || state?.status === "booked" || state?.status === "confirming";
  const alert = isWorking || !state ? null : alertMessages[state.status];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isBusy) startTransition(pay);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-step-sm">
      <div role="alert">
        {alert && (
          <p className="flex items-start gap-step-sm border-2 border-error bg-error-container p-step-sm font-medium text-body-sm text-on-error-container">
            <NoticeIcon />
            {alert}
          </p>
        )}
      </div>
      <button
        type="submit"
        aria-disabled={isBusy}
        className="inline-flex min-h-12 w-full items-center justify-center gap-step-sm border-2 border-primary bg-secondary px-step-xl py-step-md font-bold font-mono text-label-lg text-on-secondary uppercase transition-colors duration-state-change hover:bg-primary hover:text-on-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-65"
      >
        {isBusy ? (
          "Processing your payment…"
        ) : (
          <>
            <span>
              Pay <span className="font-sans">{total}</span>
            </span>
            <ArrowIcon />
          </>
        )}
      </button>
      <p className="border border-primary/40 bg-surface-container-low px-step-sm py-step-xs text-center text-body-sm">
        This is a demo in Razorpay test mode. No real money moves, so pay with a
        Razorpay test card.
      </p>
    </form>
  );
}
