"use client";

import { catchError, type ErrorInfo } from "next/error";
import type { ReactNode } from "react";

function SessionsFallback(
  _props: { children: ReactNode },
  { retry }: ErrorInfo,
) {
  return (
    <div role="alert" className="flex flex-col items-start gap-step-md">
      <p className="font-mono text-label-md text-on-primary">
        The calendar got a little smudged. Give it another go.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="min-h-12 border-2 border-on-primary bg-tertiary-container px-step-lg font-bold font-mono text-label-md text-primary uppercase hover:bg-surface-variant"
      >
        Try again
      </button>
    </div>
  );
}

export const SessionsBoundary = catchError(SessionsFallback);
