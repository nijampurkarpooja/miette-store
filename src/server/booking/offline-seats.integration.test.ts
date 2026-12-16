import { asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import * as schema from "../db/schema.ts";
import { holds, sessions } from "../db/schema.ts";
import { adjustOfflineSeats, nextOfflineSeats } from "./offline-seats.ts";
import { syncExperiences } from "./schedule-sessions.ts";

const NOW = new Date("2026-06-01T10:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

async function insertSession(days: number, offlineSeats = 0) {
  const startsAt = new Date(NOW.getTime() + days * DAY);
  const [row] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 60 * 60 * 1000),
      priceInPaise: 120000,
      seats: 12,
      offlineSeats,
    })
    .returning({ id: sessions.id });
  return row.id;
}

async function holdSeats(sessionId: string, seats: number) {
  await db.insert(holds).values({
    sessionId,
    seats,
    name: "Asha",
    email: "asha@example.com",
    expiresAt: new Date(NOW.getTime() + 60 * 1000),
  });
}

async function waitForLockWaiter() {
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    const { rows } = await pool.query(
      `select count(*)::int as waiting from pg_stat_activity
       where datname = current_database() and wait_event_type = 'Lock'`,
    );
    if (rows[0].waiting > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("Timed out waiting for a blocked query");
}

async function offlineSeats() {
  const rows = await db.select().from(sessions).orderBy(asc(sessions.startsAt));
  return rows.map((row) => row.offlineSeats);
}

function sequence(...values: number[]) {
  let call = 0;
  return () => values[call++ % values.length];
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

describe("nextOfflineSeats", () => {
  it("sells out or partly fills an untouched Session", () => {
    expect(nextOfflineSeats(0, 12, sequence(0.2))).toBe(12);
    expect(nextOfflineSeats(0, 12, sequence(0.3, 0.999))).toBe(8);
    expect(nextOfflineSeats(0, 4, sequence(0.3, 0.999))).toBe(4);
  });

  it("releases, fills or leaves a filled Session alone", () => {
    expect(nextOfflineSeats(6, 12, sequence(0.05, 0.999))).toBe(3);
    expect(nextOfflineSeats(6, 12, sequence(0.15, 0.999))).toBe(9);
    expect(nextOfflineSeats(6, 12, sequence(0.5))).toBe(6);
  });

  it("stays between 0 and capacity", () => {
    expect(nextOfflineSeats(1, 12, sequence(0.05, 0.999))).toBe(0);
    expect(nextOfflineSeats(11, 12, sequence(0.15, 0.999))).toBe(12);
  });
});

describe("adjustOfflineSeats", () => {
  it("always leaves at least one upcoming Session sold out", async () => {
    await insertSession(1);
    await insertSession(8);
    await adjustOfflineSeats(db, NOW, sequence(0.5));
    expect(await offlineSeats()).toContain(12);
  });

  it("releases Seats and does not sell the same Session out again", async () => {
    await insertSession(1, 12);
    await insertSession(8, 5);
    await adjustOfflineSeats(db, NOW, sequence(0.05, 0, 0.5, 0));
    expect(await offlineSeats()).toEqual([11, 12]);
  });

  it("never exceeds capacity over many runs", async () => {
    await insertSession(1);
    await insertSession(8);
    await insertSession(15);
    const random = sequence(0.15, 0.999, 0.3, 0.999, 0.01, 0.5, 0.99);
    for (let run = 0; run < 40; run++) {
      await adjustOfflineSeats(db, NOW, random);
      for (const count of await offlineSeats()) {
        expect(count).toBeGreaterThanOrEqual(0);
        expect(count).toBeLessThanOrEqual(12);
      }
    }
  });

  it("leaves started Sessions untouched", async () => {
    await insertSession(-1, 3);
    await insertSession(0, 0);
    await adjustOfflineSeats(db, NOW, sequence(0.05, 0.999));
    expect(await offlineSeats()).toEqual([3, 0]);
  });

  it("sells out only the Seats not held", async () => {
    const id = await insertSession(1);
    await holdSeats(id, 4);
    await adjustOfflineSeats(db, NOW, sequence(0.5));
    expect(await offlineSeats()).toEqual([8]);
  });

  it("sells out another Session when one is full of Holds", async () => {
    const full = await insertSession(1);
    await insertSession(8);
    for (let hold = 0; hold < 3; hold++) await holdSeats(full, 4);
    await adjustOfflineSeats(db, NOW, sequence(0.5));
    expect(await offlineSeats()).toEqual([0, 12]);
  });

  it("copes with a late clock counting more held Seats than exist", async () => {
    const full = await insertSession(1);
    for (let hold = 0; hold < 6; hold++) await holdSeats(full, 4);
    await adjustOfflineSeats(db, NOW, sequence(0.5));
    expect(await offlineSeats()).toEqual([0]);
  });

  it("keeps Offline Seats and held Seats within capacity over many runs", async () => {
    const heldSession = await insertSession(1);
    await insertSession(8);
    await holdSeats(heldSession, 4);
    const random = sequence(0.15, 0.999, 0.3, 0.999, 0.01, 0.5, 0.99);
    for (let run = 0; run < 40; run++) {
      await adjustOfflineSeats(db, NOW, random);
      const [first, second] = await offlineSeats();
      expect(first).toBeLessThanOrEqual(8);
      expect(second).toBeLessThanOrEqual(12);
    }
  });

  it("respects a Hold committed while the job waits on the Session", async () => {
    const id = await insertSession(1);
    const blocker = await pool.connect();
    let job: Promise<void>;
    try {
      await blocker.query("begin");
      await blocker.query("select id from sessions where id = $1 for update", [
        id,
      ]);
      await blocker.query(
        `insert into holds (session_id, seats, name, email, expires_at)
         values ($1, 4, 'Asha', 'asha@example.com', $2)`,
        [id, new Date(NOW.getTime() + 60 * 1000)],
      );
      job = adjustOfflineSeats(db, NOW, sequence(0.5));
      await waitForLockWaiter();
      await blocker.query("commit");
    } finally {
      blocker.release();
    }
    await job;
    expect(await offlineSeats()).toEqual([8]);
  });
});
