import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import {
  bookings,
  experiences,
  holds,
  payments,
  sessions,
} from "../db/schema.ts";

export function holdAmountInPaise(hold: {
  seats: number;
  priceInPaise: number;
}): number {
  return hold.seats * hold.priceInPaise;
}

export async function findHold(
  db: NodePgDatabase<typeof schema>,
  holdId: string,
) {
  const [hold] = await db
    .select({
      seats: holds.seats,
      orderId: holds.orderId,
      expiresAt: holds.expiresAt,
      startsAt: sessions.startsAt,
      endsAt: sessions.endsAt,
      priceInPaise: sessions.priceInPaise,
      experienceTitle: experiences.title,
      experienceSlug: experiences.slug,
      bookingId: bookings.id,
      paidInPaise: payments.amountInPaise,
      refundId: payments.refundId,
    })
    .from(holds)
    .innerJoin(sessions, eq(sessions.id, holds.sessionId))
    .innerJoin(experiences, eq(experiences.id, sessions.experienceId))
    .leftJoin(bookings, eq(bookings.holdId, holds.id))
    .leftJoin(payments, eq(payments.orderId, holds.orderId))
    .where(eq(holds.id, holdId));
  return hold ?? null;
}
