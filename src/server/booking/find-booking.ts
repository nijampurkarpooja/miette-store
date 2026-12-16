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

export async function findBooking(
  db: NodePgDatabase<typeof schema>,
  bookingId: string,
) {
  const [booking] = await db
    .select({
      reference: bookings.reference,
      seats: holds.seats,
      amountInPaise: payments.amountInPaise,
      startsAt: sessions.startsAt,
      endsAt: sessions.endsAt,
      experienceTitle: experiences.title,
    })
    .from(bookings)
    .innerJoin(holds, eq(holds.id, bookings.holdId))
    .innerJoin(payments, eq(payments.id, bookings.paymentId))
    .innerJoin(sessions, eq(sessions.id, holds.sessionId))
    .innerJoin(experiences, eq(experiences.id, sessions.experienceId))
    .where(eq(bookings.id, bookingId));
  return booking ?? null;
}
