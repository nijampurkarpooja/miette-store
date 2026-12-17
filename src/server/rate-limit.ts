import { createHash } from "node:crypto";
import { lte, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "./db/schema.ts";
import { rateLimits } from "./db/schema.ts";

const WINDOW_MS = 60 * 60 * 1000;

export async function isWithinHourlyLimit(
  db: NodePgDatabase<typeof schema>,
  {
    form,
    by,
    value,
    limit,
  }: { form: string; by: "ip" | "email"; value: string; limit: number },
  now: Date,
): Promise<boolean> {
  const key = createHash("sha256")
    .update(`${form}:${by}:${value.toLowerCase()}`)
    .digest("hex");
  const windowStart = new Date(
    Math.floor(now.getTime() / WINDOW_MS) * WINDOW_MS,
  );
  const [{ attempts }] = await db
    .insert(rateLimits)
    .values({ windowStart, key })
    .onConflictDoUpdate({
      target: [rateLimits.windowStart, rateLimits.key],
      set: { attempts: sql`${rateLimits.attempts} + 1` },
    })
    .returning({ attempts: rateLimits.attempts });
  return attempts <= limit;
}

export async function deletePastRateLimits(
  db: NodePgDatabase<typeof schema>,
  now: Date,
): Promise<void> {
  await db
    .delete(rateLimits)
    .where(lte(rateLimits.windowStart, new Date(now.getTime() - WINDOW_MS)));
}
