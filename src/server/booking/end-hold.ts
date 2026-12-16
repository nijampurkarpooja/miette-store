import { and, eq, gt } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { bookings, holds } from "../db/schema.ts";
import { findHold } from "./find-hold.ts";
import { lockSessionOfHold } from "./lock-session.ts";

const CLOCK_SKEW_MARGIN_MS = 60 * 1000;

export async function endHold(
  db: NodePgDatabase<typeof schema>,
  holdId: string,
  clock: () => Date,
): Promise<{ status: "ended" | "booked" }> {
  const hold = await findHold(db, holdId);
  if (hold?.bookingId) return { status: "booked" };
  if (!hold || hold.expiresAt <= clock()) return { status: "ended" };

  return db.transaction(async (tx) => {
    await lockSessionOfHold(tx, holdId);

    const [booking] = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .where(eq(bookings.holdId, holdId));
    if (booking) return { status: "booked" };

    const now = clock();
    await tx
      .update(holds)
      .set({ expiresAt: new Date(now.getTime() - CLOCK_SKEW_MARGIN_MS) })
      .where(and(eq(holds.id, holdId), gt(holds.expiresAt, now)));
    return { status: "ended" };
  });
}
