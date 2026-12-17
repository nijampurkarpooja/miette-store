import { and, eq, gt, inArray, isNotNull, or, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { bookings, holds } from "../db/schema.ts";

export async function takenSeatsBySession<
  TSchema extends Record<string, unknown>,
>(
  db: NodePgDatabase<TSchema>,
  sessionIds: string[],
  now: Date,
  email?: string,
): Promise<Map<string, number>> {
  if (sessionIds.length === 0) return new Map();
  const rows = await db
    .select({
      sessionId: holds.sessionId,
      taken: sql<number>`sum(${holds.seats})::int`,
    })
    .from(holds)
    .leftJoin(bookings, eq(bookings.holdId, holds.id))
    .where(
      and(
        inArray(holds.sessionId, sessionIds),
        or(isNotNull(bookings.id), gt(holds.expiresAt, now)),
        email === undefined
          ? undefined
          : sql`lower(${holds.email}) = lower(${email})`,
      ),
    )
    .groupBy(holds.sessionId);
  return new Map(rows.map((row) => [row.sessionId, row.taken]));
}
