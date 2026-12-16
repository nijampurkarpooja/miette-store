import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import * as schema from "./db/schema.ts";
import { rateLimits } from "./db/schema.ts";
import { deletePastRateLimits, isWithinHourlyLimit } from "./rate-limit.ts";

const NOW = new Date("2026-06-01T10:15:00.000Z");
const HOUR = 60 * 60 * 1000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

const email = {
  form: "hold",
  by: "email" as const,
  value: "asha@example.com",
  limit: 2,
};

beforeEach(async () => {
  await db.delete(rateLimits);
});

afterEach(async () => {
  await db.delete(rateLimits);
});

afterAll(() => pool.end());

describe("isWithinHourlyLimit", () => {
  it("allows tries up to the limit, then refuses until the next hour", async () => {
    expect(await isWithinHourlyLimit(db, email, NOW)).toBe(true);
    expect(await isWithinHourlyLimit(db, email, NOW)).toBe(true);
    expect(await isWithinHourlyLimit(db, email, NOW)).toBe(false);
    const nextHour = new Date(NOW.getTime() + HOUR);
    expect(await isWithinHourlyLimit(db, email, nextHour)).toBe(true);
  });

  it("counts every try made at the same moment", async () => {
    const tries = await Promise.all(
      Array.from({ length: 8 }, () => isWithinHourlyLimit(db, email, NOW)),
    );
    expect(tries.filter(Boolean)).toHaveLength(2);
  });

  it("ignores letter case and counts each form and kind separately", async () => {
    const once = { ...email, limit: 1 };
    expect(await isWithinHourlyLimit(db, once, NOW)).toBe(true);
    const upperCase = { ...once, value: "ASHA@example.com" };
    expect(await isWithinHourlyLimit(db, upperCase, NOW)).toBe(false);
    const otherForm = { ...once, form: "waitlist" };
    expect(await isWithinHourlyLimit(db, otherForm, NOW)).toBe(true);
    const otherKind = { ...once, by: "ip" as const };
    expect(await isWithinHourlyLimit(db, otherKind, NOW)).toBe(true);
  });

  it("never stores the value itself", async () => {
    await isWithinHourlyLimit(db, email, NOW);
    const rows = await db.select().from(rateLimits);
    expect(JSON.stringify(rows)).not.toContain("asha");
  });
});

describe("deletePastRateLimits", () => {
  it("keeps the current hour and deletes earlier ones", async () => {
    await isWithinHourlyLimit(db, email, new Date(NOW.getTime() - HOUR));
    await isWithinHourlyLimit(db, email, NOW);
    await deletePastRateLimits(db, NOW);
    const rows = await db.select().from(rateLimits);
    expect(rows.map((row) => row.windowStart)).toEqual([
      new Date("2026-06-01T10:00:00.000Z"),
    ]);
  });
});
