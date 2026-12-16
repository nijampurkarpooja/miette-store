"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  startTransition,
  useActionState,
  useId,
  useTransition,
} from "react";
import {
  type ReleaseHoldState,
  releaseHold,
} from "@/server/actions/release-hold";

export function ChangeHoldButton({
  holdId,
  bookingHref,
}: {
  holdId: string;
  bookingHref: string;
}) {
  const hintId = useId();
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();
  const [state, release, isPending] = useActionState(
    async (): Promise<ReleaseHoldState> => {
      const result = await releaseHold(holdId).catch(
        (): ReleaseHoldState => ({ status: "failed" }),
      );
      if (result.status === "ended") {
        startNavigation(() => router.replace(bookingHref));
      }
      if (result.status === "booked") {
        window.location.reload();
      }
      return result;
    },
    null,
  );
  const isBusy = isPending || isNavigating || state?.status === "booked";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isBusy) startTransition(release);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col items-start sm:items-end sm:text-right"
    >
      <button
        type="submit"
        aria-disabled={isBusy}
        aria-describedby={hintId}
        className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-65"
      >
        {isBusy ? "Ending your Hold…" : "Change Seats or Session"}
      </button>
      <p id={hintId}>This ends your Hold.</p>
      <div role="alert">
        {state?.status === "failed" && !isBusy && (
          <p className="font-medium text-error">
            We couldn't end your Hold. Please try again.
          </p>
        )}
      </div>
    </form>
  );
}
