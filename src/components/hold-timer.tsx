"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ClockIcon } from "@/components/icons";
import { formatCountdown } from "@/lib/session-time";

const NEARLY_OUT_MS = 2 * 60 * 1000;

export function HoldTimer({
  remainingMs,
  heldUntil,
}: {
  remainingMs: number;
  heldUntil: string;
}) {
  const router = useRouter();
  const deadline = useRef<number | null>(null);
  const [left, setLeft] = useState(remainingMs);

  useEffect(() => {
    deadline.current ??= Date.now() + remainingMs;
    const endsAt = deadline.current;
    function tick() {
      const now = Math.max(0, endsAt - Date.now());
      setLeft(now);
      if (now === 0 && navigator.onLine) {
        clearInterval(interval);
        router.refresh();
      }
    }
    const interval = setInterval(tick, 1000);
    tick();
    return () => clearInterval(interval);
  }, [remainingMs, router]);

  const isNearlyOut = left <= NEARLY_OUT_MS;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-step-sm border-2 border-primary p-step-md transition-colors duration-state-change ${isNearlyOut ? "bg-tertiary-container" : "bg-surface-variant"}`}
    >
      <div className="flex items-center gap-step-sm">
        <ClockIcon />
        <div>
          <p
            role="timer"
            className="font-bold font-mono text-label-lg tabular-nums"
          >
            {formatCountdown(left)} left to pay
          </p>
          <p role="status" className="font-medium text-body-sm">
            {isNearlyOut && "Less than 2 minutes left"}
          </p>
        </div>
      </div>
      <p className="border border-primary bg-surface-container-lowest px-2.5 py-1 font-mono text-label-sm">
        Held until {heldUntil}
      </p>
    </div>
  );
}
