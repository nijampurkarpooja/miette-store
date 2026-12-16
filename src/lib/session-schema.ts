import { z } from "zod";

const sessionStatusSchema = z.enum(["available", "waitlist", "full"]);

export type SessionStatus = z.infer<typeof sessionStatusSchema>;

export function seatsLabel({
  seatsLeft,
  status,
}: {
  seatsLeft: number;
  status: SessionStatus;
}): string {
  if (status === "waitlist") return "Waitlist open";
  if (status === "full") return "Fully booked";
  return seatsLeft === 1 ? "1 Seat left" : `${seatsLeft} Seats left`;
}

export const sessionsResponseSchema = z.object({
  sessions: z.array(
    z.object({
      id: z.string(),
      startsAt: z.iso.datetime(),
      endsAt: z.iso.datetime(),
      priceInPaise: z.number().int(),
      seatsLeft: z.number().int(),
      status: sessionStatusSchema,
    }),
  ),
});

export type SessionSummary = z.infer<
  typeof sessionsResponseSchema
>["sessions"][number];

export function toSessionSummary(session: {
  id: string;
  startsAt: Date;
  endsAt: Date;
  priceInPaise: number;
  seatsLeft: number;
  status: SessionStatus;
}): SessionSummary {
  return {
    id: session.id,
    startsAt: session.startsAt.toISOString(),
    endsAt: session.endsAt.toISOString(),
    priceInPaise: session.priceInPaise,
    seatsLeft: session.seatsLeft,
    status: session.status,
  };
}
