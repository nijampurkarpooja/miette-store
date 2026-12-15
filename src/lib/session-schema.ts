import { z } from "zod";

export const sessionsResponseSchema = z.object({
  sessions: z.array(
    z.object({
      id: z.string(),
      startsAt: z.iso.datetime(),
      endsAt: z.iso.datetime(),
      priceInPaise: z.number().int(),
      seatsLeft: z.number().int(),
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
}): SessionSummary {
  return {
    id: session.id,
    startsAt: session.startsAt.toISOString(),
    endsAt: session.endsAt.toISOString(),
    priceInPaise: session.priceInPaise,
    seatsLeft: session.seatsLeft,
  };
}
