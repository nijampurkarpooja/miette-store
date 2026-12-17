import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { holds, sessions } from "../db/schema.ts";

export async function lockSessionOfHold<
  TSchema extends Record<string, unknown>,
>(tx: NodePgDatabase<TSchema>, holdId: string): Promise<void> {
  await tx
    .select({ id: sessions.id })
    .from(sessions)
    .innerJoin(holds, eq(holds.sessionId, sessions.id))
    .where(eq(holds.id, holdId))
    .for("update", { of: sessions });
}
