import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { experiences, sessions } from "../db/schema.ts";
import { seatsLeft, sessionStatus } from "./availability.ts";

const NOW = new Date("2026-06-01T10:00:00.000Z");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { casing: "snake_case" });

async function insertSession(startsAt: Date, offlineSeats = 0) {
  const [row] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 2 * 60 * 60 * 1000),
      priceInPaise: 150000,
      seats: 8,
      offlineSeats,
    })
    .returning({ id: sessions.id });
  return row.id;
}

beforeAll(async () => {
  await db
    .insert(experiences)
    .values({
      id: "exp_riso_poster",
      slug: "riso-poster",
      title: "Riso Poster",
      priceInPaise: 150000,
      rotationPosition: 1,
    })
    .onConflictDoNothing();
});

afterAll(() => pool.end());

describe("sessions table rules", () => {
  const startsAt = new Date("2026-07-01T10:00:00.000Z");
  const valid = {
    experienceId: "exp_riso_poster",
    startsAt,
    endsAt: new Date(startsAt.getTime() + 60 * 60 * 1000),
    priceInPaise: 150000,
    seats: 8,
  };

  it("rejects a Session that ends before it starts", async () => {
    await expect(
      db.insert(sessions).values({ ...valid, endsAt: startsAt }),
    ).rejects.toThrow();
  });

  it("rejects a Session with no Seats", async () => {
    await expect(
      db.insert(sessions).values({ ...valid, seats: 0 }),
    ).rejects.toThrow();
  });

  it.each([-1, 9])(
    "rejects %i Offline Seats out of 8",
    async (offlineSeats) => {
      await expect(
        db.insert(sessions).values({ ...valid, offlineSeats }),
      ).rejects.toThrow();
    },
  );

  it("rejects a second Session of the same Experience at the same time", async () => {
    await db.insert(sessions).values(valid);
    await expect(db.insert(sessions).values(valid)).rejects.toThrow();
  });
});

describe("seatsLeft", () => {
  it("returns the capacity of a future Session", async () => {
    const id = await insertSession(new Date("2026-06-02T10:00:00.000Z"));
    expect(await seatsLeft(db, id, NOW)).toBe(8);
  });

  it("subtracts Offline Seats", async () => {
    const some = await insertSession(new Date("2026-06-03T10:00:00.000Z"), 3);
    const all = await insertSession(new Date("2026-06-04T10:00:00.000Z"), 8);
    expect(await seatsLeft(db, some, NOW)).toBe(5);
    expect(await seatsLeft(db, all, NOW)).toBe(0);
  });

  it("returns 0 once the Session has started, including at the start instant", async () => {
    const id = await insertSession(NOW);
    expect(await seatsLeft(db, id, NOW)).toBe(0);
    expect(await seatsLeft(db, id, new Date(NOW.getTime() + 1))).toBe(0);
  });

  it("returns null for an unknown Session", async () => {
    expect(
      await seatsLeft(db, "00000000-0000-4000-8000-000000000000", NOW),
    ).toBeNull();
  });
});

describe("sessionStatus", () => {
  const startingIn = (ms: number, seats: number) =>
    sessionStatus(
      { startsAt: new Date(NOW.getTime() + ms), seatsLeft: seats },
      NOW,
    );
  const TWELVE_HOURS = 12 * 60 * 60 * 1000;

  it("is available while any Seat is left, however close the start", () => {
    expect(startingIn(1000, 1)).toBe("available");
  });

  it("offers the waitlist only while the start is more than 12 hours away", () => {
    expect(startingIn(TWELVE_HOURS + 1, 0)).toBe("waitlist");
    expect(startingIn(TWELVE_HOURS, 0)).toBe("full");
  });
});
