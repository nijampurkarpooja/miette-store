import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import * as schema from "../db/schema.ts";
import { experiences as experiencesTable, sessions } from "../db/schema.ts";
import { syncExperiences } from "./schedule-sessions.ts";
import {
  listScheduledExperienceSlugs,
  listUpcomingSessions,
} from "./upcoming-sessions.ts";

const NOW = new Date("2026-06-01T10:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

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

beforeEach(async () => {
  await db.delete(sessions);
  await syncExperiences(db);
});

afterEach(() => db.delete(sessions));

afterAll(() => pool.end());

describe("listUpcomingSessions", () => {
  it("returns an empty list when there are no Sessions", async () => {
    expect(await listUpcomingSessions(db, NOW)).toEqual([]);
  });

  it("orders by start time and carries the Experience and Seats left", async () => {
    await insertSession("exp_riso_poster", at(3));
    await insertSession("exp_pocket_zine", at(1));
    await insertSession("exp_riso_poster", at(2));

    const result = await listUpcomingSessions(db, NOW);

    expect(result.map((session) => session.startsAt)).toEqual([
      at(1),
      at(2),
      at(3),
    ]);
    expect(result[0]).toMatchObject({
      experienceSlug: "pocket-zine-afternoon",
      experienceTitle: "Pocket Zine Afternoon",
      endsAt: new Date(at(1).getTime() + 2 * HOUR),
      priceInPaise: 120000,
      seatsLeft: 8,
    });
  });

  it("excludes past Sessions and one starting at the clock instant", async () => {
    await insertSession("exp_riso_poster", at(-1));
    await insertSession("exp_riso_poster", NOW);
    await insertSession("exp_riso_poster", new Date(NOW.getTime() + 1));

    const result = await listUpcomingSessions(db, NOW);

    expect(result.map((session) => session.startsAt)).toEqual([
      new Date(NOW.getTime() + 1),
    ]);
  });

  it("filters by Experience slug", async () => {
    await insertSession("exp_riso_poster", at(1));
    await insertSession("exp_pocket_zine", at(2));

    const result = await listUpcomingSessions(db, NOW, "riso-poster-night");

    expect(result.map((session) => session.experienceSlug)).toEqual([
      "riso-poster-night",
    ]);
    expect(await listUpcomingSessions(db, NOW, "no-such")).toEqual([]);
  });
});

describe("listScheduledExperienceSlugs", () => {
  it("separates Experiences in the Rotation from ones only ever scheduled", async () => {
    const rows = await db.select().from(experiencesTable);
    const [first, second, third] = rows;
    await insertSession(first.id, at(-7));
    await insertSession(second.id, at(-7));
    await insertSession(second.id, at(7));
    const result = await listScheduledExperienceSlugs(db, NOW);
    expect(result.inRotation).toEqual([second.slug]);
    expect([...result.everScheduled].sort()).toEqual(
      [first.slug, second.slug].sort(),
    );
    expect(result.everScheduled).not.toContain(third.slug);
  });
});
