"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  startTransition,
  useActionState,
  useTransition,
} from "react";
import { ArrowIcon, NoticeIcon } from "@/components/icons";
import { type PayHoldState, payHold } from "@/server/actions/pay-hold";

const alertMessages: Partial<Record<PayHoldState["status"], string>> = {
  failed:
    "We couldn't confirm your payment. Check your connection and try again. If it already went through, we'll show your Booking.",
  "too-many-tries":
    "Too many payment tries from your network. Please wait an hour, then hold your Seats again. You haven't been charged.",
};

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
    async (): Promise<PayHoldState> => {
      const result = await payHold(holdId).catch(
        (): PayHoldState => ({ status: "failed" }),
      );
      if (result.status === "booked") {
        window.location.replace(`/booking/${result.bookingId}`);
      }
      if (result.status === "hold-ended") {
        startNavigation(() => router.refresh());
      }
      return result;
    },
    null,
  );
  const isBusy = isPending || isNavigating || state?.status === "booked";
  const alert = isBusy || !state ? null : alertMessages[state.status];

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
          "Confirming your payment…"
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
        This is a demo. No real money moves and no card is needed.
      </p>
    </form>
  );
}
