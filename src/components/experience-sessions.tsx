"use client";

import { useEffect, useState } from "react";
import { BookingForm } from "@/components/booking-form";
import { SessionRow } from "@/components/session-row";
import {
  type SessionSummary,
  sessionsResponseSchema,
} from "@/lib/session-schema";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; sessions: SessionSummary[]; isBookable: boolean };

const message = "font-mono text-label-md text-on-primary";

export function ExperienceSessions({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/experiences/${slug}/sessions`, {
      signal: controller.signal,
      cache: attempt === 0 ? "default" : "no-store",
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Status ${response.status}`);
        return response.json();
      })
      .then((body) => {
        const { sessions } = sessionsResponseSchema.parse(body);
        setState({
          status: "ready",
          sessions,
          isBookable: sessions.some(({ status }) => status === "available"),
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setState((current) =>
          current.status === "ready" ? current : { status: "error" },
        );
      });
    return () => controller.abort();
  }, [slug, attempt]);

  function updateSeatsLeft(sessionId: string, seatsLeft: number) {
    setState((current) => {
      if (current.status !== "ready") return current;
      const sessions = current.sessions.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              seatsLeft,
              status:
                seatsLeft > 0 ? ("available" as const) : ("full" as const),
            }
          : session,
      );
      return { ...current, sessions };
    });
  }

  if (state.status === "loading") {
    return (
      <p role="status" className={`${message} animate-pulse`}>
        Checking upcoming Sessions…
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <div role="alert" className="flex flex-col items-start gap-step-md">
        <p className={message}>
          The calendar got a little smudged. Give it another go.
        </p>
        <button
          type="button"
          onClick={() => {
            setState({ status: "loading" });
            setAttempt((count) => count + 1);
          }}
          className="min-h-12 border-2 border-on-primary bg-tertiary-container px-step-lg font-bold font-mono text-label-md text-primary uppercase hover:bg-surface-variant"
        >
          Try again
        </button>
      </div>
    );
  }
  if (state.sessions.length === 0) {
    return (
      <p className={message}>
        Nothing on the calendar for this one just now. The table fills up again
        soon, so check back shortly.
      </p>
    );
  }
  if (state.isBookable) {
    return (
      <BookingForm
        title={title}
        sessions={state.sessions}
        onSeatsLeft={updateSeatsLeft}
      />
    );
  }
  return (
    <ul className="flex list-[''] flex-col gap-step-md">
      {state.sessions.map((session) => (
        <SessionRow key={session.id} session={session} />
      ))}
    </ul>
  );
}
