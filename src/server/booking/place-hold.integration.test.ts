import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import * as schema from "../db/schema.ts";
import { holds, sessions } from "../db/schema.ts";
import { HOLD_DURATION_MS, placeHold } from "./place-hold.ts";
import { syncExperiences } from "./schedule-sessions.ts";
import { seatsOf } from "./seat-ledger.ts";
import { listUpcomingSessions } from "./upcoming-sessions.ts";

const NOW = new Date("2026-06-01T10:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const CONCURRENT_GUESTS = 10;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: CONCURRENT_GUESTS + 5,
});
const db = drizzle(pool, { schema, casing: "snake_case" });

async function insertSession(days = 1, seats = 8) {
  const startsAt = new Date(NOW.getTime() + days * 24 * HOUR);
  const [row] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 2 * HOUR),
      priceInPaise: 120000,
      seats,
    })
    .returning({ id: sessions.id });
  return row.id;
}

function guest(
  sessionId: string,
  seats: number,
  email = `${randomUUID()}@example.com`,
) {
  return {
    sessionId,
    seats,
    name: "Asha",
    email,
    phone: null,
  };
}

async function waitForLockWaiters(count: number) {
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    const { rows } = await pool.query(
      `select count(*)::int as waiting from pg_stat_activity
       where datname = current_database() and wait_event_type = 'Lock'`,
    );
    if (rows[0].waiting >= count) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("Timed out waiting for a blocked query");
}

beforeEach(async () => {
  await db.delete(holds);
  await db.delete(sessions);
  await syncExperiences(db);
});

afterEach(async () => {
  await db.delete(holds);
  await db.delete(sessions);
});

afterAll(() => pool.end());

describe("placeHold", () => {
  it("stores the Hold for 10 minutes and takes its Seats", async () => {
    const sessionId = await insertSession();

    const result = await placeHold(
      db,
      guest(sessionId, 3, "asha@example.com"),
      NOW,
    );

    expect(result).toEqual({
      status: "placed",
      holdId: expect.any(String),
      expiresAt: new Date(NOW.getTime() + HOLD_DURATION_MS),
    });
    expect(HOLD_DURATION_MS).toBe(10 * 60 * 1000);
    const [stored] = await db.select().from(holds);
    expect(stored).toMatchObject({
      sessionId,
      seats: 3,
      name: "Asha",
      email: "asha@example.com",
      phone: null,
      expiresAt: new Date(NOW.getTime() + 10 * 60 * 1000),
    });
    expect((await seatsOf(db, sessionId, NOW))?.seatsLeft).toBe(5);
  });

  it("refuses more Seats than are left, says how many remain and stores nothing", async () => {
    const sessionId = await insertSession();
    await placeHold(db, guest(sessionId, 4), NOW);
    await placeHold(db, guest(sessionId, 3), NOW);

    const result = await placeHold(db, guest(sessionId, 2), NOW);

    expect(result).toEqual({
      status: "not-enough-seats",
      seatsLeft: 1,
      sessionStatus: "available",
    });
    expect(await db.select().from(holds)).toHaveLength(2);
  });

  it("refuses a Session that has started with 0 Seats left", async () => {
    const sessionId = await insertSession(0);
    const result = await placeHold(db, guest(sessionId, 1), NOW);
    expect(result).toEqual({
      status: "not-enough-seats",
      seatsLeft: 0,
      sessionStatus: "full",
    });
    expect(await db.select().from(holds)).toHaveLength(0);
  });

  it("reports an unknown Session", async () => {
    const result = await placeHold(
      db,
      guest("00000000-0000-4000-8000-000000000000", 1),
      NOW,
    );
    expect(result).toEqual({ status: "unknown-session" });
  });

  it.each([-1, 0, 1.5, 5, Number.NaN])(
    "rejects %d Seats without putting Guest details in the error",
    async (seats) => {
      const sessionId = await insertSession();
      await expect(placeHold(db, guest(sessionId, seats), NOW)).rejects.toThrow(
        "Seats must be a whole number from 1 to 4",
      );
      expect(await db.select().from(holds)).toHaveLength(0);
    },
  );

  it.each([0, 5])("rejects %i Seats in the database", async (seats) => {
    const sessionId = await insertSession();
    await expect(
      db.insert(holds).values({ ...guest(sessionId, seats), expiresAt: NOW }),
    ).rejects.toThrow();
  });

  it("frees its Seats at exactly 10 minutes and not a millisecond before", async () => {
    const sessionId = await insertSession();
    await placeHold(db, guest(sessionId, 4), NOW);
    const expiry = NOW.getTime() + HOLD_DURATION_MS;

    expect(
      (await seatsOf(db, sessionId, new Date(expiry - 1)))?.seatsLeft,
    ).toBe(4);
    expect((await seatsOf(db, sessionId, new Date(expiry)))?.seatsLeft).toBe(8);
  });

  it("never oversells when many Guests hold the last Seats at once", async () => {
    const sessionId = await insertSession(1, 2);
    const blocker = await pool.connect();
    let results: Awaited<ReturnType<typeof placeHold>>[];
    try {
      await blocker.query("begin");
      await blocker.query("select id from sessions where id = $1 for update", [
        sessionId,
      ]);
      const attempts = Array.from({ length: CONCURRENT_GUESTS }, () =>
        placeHold(db, guest(sessionId, 1), NOW),
      );
      await waitForLockWaiters(CONCURRENT_GUESTS);
      await blocker.query("commit");
      results = await Promise.all(attempts);
    } finally {
      blocker.release();
    }

    expect(results.filter((r) => r.status === "placed")).toHaveLength(2);
    expect(results.filter((r) => r.status === "not-enough-seats")).toEqual(
      Array(CONCURRENT_GUESTS - 2).fill({
        status: "not-enough-seats",
        seatsLeft: 0,
        sessionStatus: "waitlist",
      }),
    );
    expect(await db.select().from(holds)).toHaveLength(2);
  });
});

describe("listUpcomingSessions with Holds", () => {
  it("reflects active Holds and status, per Session", async () => {
    const held = await insertSession(1, 4);
    const other = await insertSession(2, 4);
    await placeHold(db, guest(held, 4), NOW);

    const [first, second] = await listUpcomingSessions(db, NOW);

    expect(first).toMatchObject({ id: held, seatsLeft: 0, status: "waitlist" });
    expect(second).toMatchObject({
      id: other,
      seatsLeft: 4,
      status: "available",
    });

    const later = new Date(NOW.getTime() + HOLD_DURATION_MS);
    const [expired] = await listUpcomingSessions(db, later);
    expect(expired).toMatchObject({ id: held, seatsLeft: 4 });
  });

  it("never reports below 0 Seats", async () => {
    const sessionId = await insertSession(1, 4);
    await db.insert(holds).values([
      { ...guest(sessionId, 4), expiresAt: new Date(NOW.getTime() + HOUR) },
      { ...guest(sessionId, 4), expiresAt: new Date(NOW.getTime() + HOUR) },
    ]);
    const [session] = await listUpcomingSessions(db, NOW);
    expect(session.seatsLeft).toBe(0);
    expect(
      await db.select().from(holds).where(eq(holds.sessionId, sessionId)),
    ).toHaveLength(2);
  });
});
