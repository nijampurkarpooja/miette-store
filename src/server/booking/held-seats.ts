import { and, gt, inArray, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { holds } from "../db/schema.ts";

export async function heldSeatsBySession<
  TSchema extends Record<string, unknown>,
>(
  db: NodePgDatabase<TSchema>,
  sessionIds: string[],
  now: Date,
): Promise<Map<string, number>> {
  if (sessionIds.length === 0) return new Map();
  const rows = await db
    .select({
      sessionId: holds.sessionId,
      held: sql<number>`sum(${holds.seats})::int`,
    })
    .from(holds)
    .where(and(inArray(holds.sessionId, sessionIds), gt(holds.expiresAt, now)))
    .groupBy(holds.sessionId);
  return new Map(rows.map((row) => [row.sessionId, row.held]));
}
