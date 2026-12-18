import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { experiences, sessions } from "../db/schema.ts";
import { seatsBySession, seatsOf, seatsTakenByEmail } from "./seat-ledger.ts";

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

describe("seatsOf", () => {
  const TWELVE_HOURS = 12 * 60 * 60 * 1000;

  it("returns the capacity of a future Session", async () => {
    const id = await insertSession(new Date("2026-06-02T10:00:00.000Z"));
    expect(await seatsOf(db, id, NOW)).toEqual({
      capacity: 8,
      seatsLeft: 8,
      status: "available",
    });
  });

  it("subtracts Offline Seats from Seats left but not from capacity", async () => {
    const some = await insertSession(new Date("2026-06-03T10:00:00.000Z"), 3);
    const all = await insertSession(new Date("2026-06-04T10:00:00.000Z"), 8);
    expect(await seatsOf(db, some, NOW)).toMatchObject({
      capacity: 8,
      seatsLeft: 5,
    });
    expect(await seatsOf(db, all, NOW)).toMatchObject({
      capacity: 8,
      seatsLeft: 0,
    });
  });

  it("has no Seats left once the Session has started, including at the start instant", async () => {
    const id = await insertSession(NOW);
    expect(await seatsOf(db, id, NOW)).toMatchObject({
      seatsLeft: 0,
      status: "full",
    });
    expect(await seatsOf(db, id, new Date(NOW.getTime() + 1))).toMatchObject({
      seatsLeft: 0,
      status: "full",
    });
  });

  it("offers the waitlist only while the start is more than 12 hours away", async () => {
    const waitlist = await insertSession(
      new Date(NOW.getTime() + TWELVE_HOURS + 1),
      8,
    );
    const full = await insertSession(new Date(NOW.getTime() + TWELVE_HOURS), 8);
    expect((await seatsOf(db, waitlist, NOW))?.status).toBe("waitlist");
    expect((await seatsOf(db, full, NOW))?.status).toBe("full");
  });

  it("stays available while any Seat is left, however close the start", async () => {
    const id = await insertSession(new Date(NOW.getTime() + 1000), 7);
    expect((await seatsOf(db, id, NOW))?.status).toBe("available");
  });

  it("returns null for an unknown Session", async () => {
    expect(
      await seatsOf(db, "00000000-0000-4000-8000-000000000000", NOW),
    ).toBeNull();
  });
});

describe("seatsBySession", () => {
  it("answers for several Sessions at once and skips unknown ones", async () => {
    const one = await insertSession(new Date("2026-06-05T10:00:00.000Z"), 2);
    const two = await insertSession(new Date("2026-06-06T10:00:00.000Z"), 8);
    const unknown = "00000000-0000-4000-8000-000000000000";

    const seats = await seatsBySession(db, [one, two, unknown], NOW);

    expect(seats.get(one)?.seatsLeft).toBe(6);
    expect(seats.get(two)?.status).toBe("waitlist");
    expect(seats.has(unknown)).toBe(false);
  });

  it("returns nothing for no Sessions", async () => {
    expect(await seatsBySession(db, [], NOW)).toEqual(new Map());
  });
});

describe("seatsTakenByEmail", () => {
  it("is 0 for an email with no Holds", async () => {
    const id = await insertSession(new Date("2026-06-07T10:00:00.000Z"));
    expect(await seatsTakenByEmail(db, id, "nobody@example.com", NOW)).toBe(0);
  });
});
