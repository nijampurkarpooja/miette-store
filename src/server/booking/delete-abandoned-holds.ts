import { and, eq, lte, notExists } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { bookings, holds } from "../db/schema.ts";

const ABANDONED_HOLD_RETENTION_MS = 2 * 24 * 60 * 60 * 1000;

export async function deleteAbandonedHolds(
  db: NodePgDatabase<typeof schema>,
  now: Date,
): Promise<void> {
  await db
    .delete(holds)
    .where(
      and(
        lte(
          holds.expiresAt,
          new Date(now.getTime() - ABANDONED_HOLD_RETENTION_MS),
        ),
        notExists(
          db
            .select({ id: bookings.id })
            .from(bookings)
            .where(eq(bookings.holdId, holds.id)),
        ),
      ),
    );
}
