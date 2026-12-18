import { asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { experiences as contentExperiences } from "../../content/experiences.ts";
import * as schema from "../db/schema.ts";
import { experiences as experiencesTable, sessions } from "../db/schema.ts";
import {
  isExperienceReachable,
  listScheduledExperienceIds,
  SEATS_PER_SESSION,
  scheduleUpcomingSessions,
  syncExperiences,
  UPCOMING_SESSION_COUNT,
} from "./rotation.ts";

const NOW = new Date("2026-06-01T10:00:00.000Z");
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });
const byRotation = [...contentExperiences].sort(
  (a, b) => a.rotationPosition - b.rotationPosition,
);

const HOUR = 60 * 60 * 1000;

function at(days: number) {
  return new Date(NOW.getTime() + days * 24 * HOUR);
}

async function insertSession(experienceId: string, startsAt: Date) {
  await db.insert(sessions).values({
    experienceId,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 2 * HOUR),
    priceInPaise: 120000,
    seats: 8,
  });
}

async function allSessions() {
  return db.select().from(sessions).orderBy(asc(sessions.startsAt));
}

beforeEach(async () => {
  await db.delete(sessions);
  await syncExperiences(db);
});

afterAll(() => pool.end());

describe("syncExperiences", () => {
  it("is idempotent and keeps one row per content Experience", async () => {
    await syncExperiences(db);
    const { rows } = await pool.query(
      "select count(*)::int as n from experiences",
    );
    expect(rows[0].n).toBe(contentExperiences.length);
  });

  it("recovers when stored positions and slugs no longer match content", async () => {
    const [first, second] = byRotation;
    await pool.query(
      "update experiences set rotation_position = -1, slug = 'tmp-a' where id = $1",
      [first.id],
    );
    await pool.query(
      "update experiences set rotation_position = $1, slug = $2 where id = $3",
      [first.rotationPosition, first.slug, second.id],
    );
    await syncExperiences(db);
    const { rows } = await pool.query(
      "select id, rotation_position, slug from experiences where id = any($1)",
      [[first.id, second.id]],
    );
    expect(
      rows.map((row) => [row.id, row.rotation_position, row.slug]).sort(),
    ).toEqual(
      [first, second].map((e) => [e.id, e.rotationPosition, e.slug]).sort(),
    );
  });
});

describe("scheduleUpcomingSessions", () => {
  it("tops up to the target number of Sessions and a second run creates none", async () => {
    expect(await scheduleUpcomingSessions(db, NOW, () => 0)).toBe(
      UPCOMING_SESSION_COUNT,
    );
    expect(await scheduleUpcomingSessions(db, NOW, () => 0)).toBe(0);
    expect(await allSessions()).toHaveLength(UPCOMING_SESSION_COUNT);
  });

  it("does not double-schedule when two runs overlap", async () => {
    const created = await Promise.all([
      scheduleUpcomingSessions(db, NOW, () => 0),
      scheduleUpcomingSessions(db, NOW, () => 0.99),
    ]);
    expect(created.sort()).toEqual([0, UPCOMING_SESSION_COUNT]);
    expect(await allSessions()).toHaveLength(UPCOMING_SESSION_COUNT);
  });

  it("follows Rotation order across runs and wraps 12 to 1", async () => {
    let clock = NOW;
    for (let run = 0; run < 3; run++) {
      await scheduleUpcomingSessions(db, clock, () => 0);
      clock = new Date(clock.getTime() + UPCOMING_SESSION_COUNT * WEEK_MS);
    }
    const ids = (await allSessions()).map((session) => session.experienceId);
    expect(ids).toHaveLength(3 * UPCOMING_SESSION_COUNT);
    ids.forEach((id, index) => {
      expect(id).toBe(byRotation[index % byRotation.length].id);
    });
    expect(ids[12]).toBe(byRotation[0].id);
  });

  it("places each Session in a later week, one per week", async () => {
    await scheduleUpcomingSessions(db, NOW, () => 0);
    const starts = (await allSessions()).map((session) =>
      session.startsAt.getTime(),
    );
    starts.slice(1).forEach((start, index) => {
      expect(start - starts[index]).toBe(WEEK_MS);
    });
  });

  it("chooses Friday, Saturday or Sunday in IST from the random value", async () => {
    const chosen = async (random: number) => {
      await db.delete(sessions);
      await scheduleUpcomingSessions(db, NOW, () => random);
      return (await allSessions()).map((session) =>
        session.startsAt.toISOString().slice(11, 16),
      );
    };
    expect(new Set(await chosen(0))).toEqual(new Set(["13:30"]));
    expect(new Set(await chosen(0.5))).toEqual(new Set(["08:30"]));
    expect(new Set(await chosen(0.99))).toEqual(new Set(["05:30"]));
  });

  it("gives every Session 2.5 hours, 12 Seats and its Experience price", async () => {
    await scheduleUpcomingSessions(db, NOW, () => 0.5);
    const rows = await allSessions();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.endsAt.getTime() - row.startsAt.getTime()).toBe(
        2.5 * 60 * 60 * 1000,
      );
      expect(row.seats).toBe(SEATS_PER_SESSION);
      const experience = contentExperiences.find(
        ({ id }) => id === row.experienceId,
      );
      expect(row.priceInPaise).toBe(experience?.priceInPaise);
    }
  });
});

describe("listScheduledExperienceIds", () => {
  it("separates Experiences in the Rotation from ones only ever scheduled", async () => {
    const rows = await db.select().from(experiencesTable);
    const [first, second, third] = rows;
    await insertSession(first.id, at(-7));
    await insertSession(second.id, at(-7));
    await insertSession(second.id, at(7));
    const result = await listScheduledExperienceIds(db, NOW);
    expect(result.inRotation).toEqual([second.id]);
    expect([...result.everScheduled].sort()).toEqual(
      [first.id, second.id].sort(),
    );
    expect(result.everScheduled).not.toContain(third.id);
  });
});

describe("isExperienceReachable", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is true only for Experiences in the Rotation", async () => {
    const [first, second] = await db.select().from(experiencesTable);
    await insertSession(first.id, at(-7));
    await insertSession(second.id, at(7));
    expect(await isExperienceReachable(() => db, first.id, NOW)).toBe(false);
    expect(await isExperienceReachable(() => db, second.id, NOW)).toBe(true);
  });

  it("stays reachable and logs only the message when the database fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = () => {
      throw new Error("DATABASE_URL is not set");
    };
    expect(await isExperienceReachable(failing, "exp_any", NOW)).toBe(true);
    expect(log).toHaveBeenCalledWith(
      "Rotation check failed:",
      "DATABASE_URL is not set",
    );
  });
});
