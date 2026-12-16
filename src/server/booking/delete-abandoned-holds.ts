import { lte } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { holds } from "../db/schema.ts";

const ABANDONED_HOLD_RETENTION_MS = 2 * 24 * 60 * 60 * 1000;

export async function deleteAbandonedHolds(
  db: NodePgDatabase<typeof schema>,
  now: Date,
): Promise<void> {
  await db
    .delete(holds)
    .where(
      lte(
        holds.expiresAt,
        new Date(now.getTime() - ABANDONED_HOLD_RETENTION_MS),
      ),
    );
}
