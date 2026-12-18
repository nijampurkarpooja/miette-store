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
import { findHold } from "../booking/find-hold.ts";
import { syncExperiences } from "../booking/schedule-sessions.ts";
import * as schema from "../db/schema.ts";
import {
  bookings,
  holds,
  payments,
  rateLimits,
  sessions,
} from "../db/schema.ts";

const HOUR = 60 * 60 * 1000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });
const getDb = vi.fn(() => db);
let requestHeaders = new Headers();

vi.mock("../db/index.ts", () => ({ getDb }));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));

const { holdSeats } = await import("./hold-seats.ts");

let sessionId: string;

function form(fields: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    sessionId,
    seats: "2",
    name: "Asha",
    email: "asha@example.com",
    phone: "",
    website: "",
    ...fields,
  };
  for (const [name, value] of Object.entries(values)) formData.set(name, value);
  return formData;
}

async function clearTables() {
  await db.delete(bookings);
  await db.delete(payments);
  await db.delete(holds);
  await db.delete(sessions);
  await db.delete(rateLimits);
}

beforeEach(async () => {
  vi.useFakeTimers({
    now: new Date("2026-06-01T10:15:00.000Z"),
    toFake: ["Date"],
  });
  requestHeaders = new Headers({ "x-forwarded-for": "203.0.113.7" });
  await clearTables();
  await syncExperiences(db);
  const startsAt = new Date(Date.now() + 24 * HOUR);
  const [session] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 2 * HOUR),
      priceInPaise: 120000,
      seats: 8,
    })
    .returning({ id: sessions.id });
  sessionId = session.id;
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await clearTables();
});

afterAll(() => pool.end());

describe("holdSeats", () => {
  it("places a Hold that the Hold page can show without Guest details", async () => {
    const result = await holdSeats(form());

    if (result.status !== "placed") throw new Error(result.status);
    const hold = await findHold(db, result.holdId);
    expect(hold).toMatchObject({
      seats: 2,
      priceInPaise: 120000,
      experienceTitle: "Riso Poster Night",
      experienceSlug: "riso-poster-night",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });
    expect(JSON.stringify(hold)).not.toMatch(/asha/i);
  });

  it("names every wrong field and stores nothing", async () => {
    const result = await holdSeats(
      form({ sessionId: "x", seats: "5", name: " ", email: "a@", phone: "no" }),
    );

    if (result.status !== "invalid") throw new Error(result.status);
    expect(Object.keys(result.errors).sort()).toEqual([
      "email",
      "name",
      "phone",
      "seats",
      "sessionId",
    ]);
    expect(await db.$count(holds)).toBe(0);
  });

  it("refuses a filled honeypot without touching the database", async () => {
    const result = await holdSeats(form({ website: "https://spam.example" }));

    expect(result).toEqual({ status: "failed" });
    expect(await db.$count(holds)).toBe(0);
    expect(await db.$count(rateLimits)).toBe(0);
  });

  it("refuses anything that isn't a form", async () => {
    const notAForm = { sessionId, seats: 2 } as unknown as FormData;
    expect(await holdSeats(notAForm)).toEqual({ status: "failed" });
  });

  it("says how many Seats are left when there are too few", async () => {
    await db.update(sessions).set({ offlineSeats: 7 });

    expect(await holdSeats(form())).toEqual({
      status: "not-enough-seats",
      sessionId,
      seatsLeft: 1,
      sessionStatus: "available",
    });
  });

  it("reports the waitlist when a Session more than 12 hours away is full", async () => {
    await db.update(sessions).set({ offlineSeats: 8 });

    expect(await holdSeats(form())).toEqual({
      status: "not-enough-seats",
      sessionId,
      seatsLeft: 0,
      sessionStatus: "waitlist",
    });
  });

  it("reports no Seats for a Session that doesn't exist", async () => {
    const unknown = "00000000-0000-4000-8000-000000000000";

    expect(await holdSeats(form({ sessionId: unknown }))).toEqual({
      status: "not-enough-seats",
      sessionId: unknown,
      seatsLeft: 0,
      sessionStatus: "full",
    });
  });

  it("refuses a 5th booked Seat for one email", async () => {
    const held = await holdSeats(form({ seats: "4" }));
    if (held.status !== "placed") throw new Error(held.status);
    const [payment] = await db
      .insert(payments)
      .values({ orderId: "order_1", amountInPaise: 480000 })
      .returning({ id: payments.id });
    await db.insert(bookings).values({
      holdId: held.holdId,
      paymentId: payment.id,
      reference: "MIE-22222",
    });

    expect(await holdSeats(form({ seats: "1" }))).toEqual({
      status: "seat-limit",
      sessionId,
    });
  });

  it("stops the 6th try in an hour from one email, whatever the IP", async () => {
    const statuses: string[] = [];
    for (let attempt = 1; attempt <= 6; attempt++) {
      requestHeaders = new Headers({
        "x-forwarded-for": `203.0.113.${attempt}`,
      });
      statuses.push((await holdSeats(form({ seats: "1" }))).status);
    }

    expect(statuses).toEqual([
      ...Array(4).fill("placed"),
      "seat-limit",
      "too-many-tries",
    ]);
    expect(await db.$count(holds)).toBe(4);
  });

  it("stops the 21st try in an hour from one IP, whatever the email", async () => {
    const statuses: string[] = [];
    for (let attempt = 1; attempt <= 21; attempt++) {
      const email = `guest${attempt}@example.com`;
      statuses.push((await holdSeats(form({ email }))).status);
    }

    expect(statuses.slice(0, 20)).not.toContain("too-many-tries");
    expect(statuses[20]).toBe("too-many-tries");
  });

  it("keeps Guest details out of the log when the database refuses", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    getDb.mockImplementationOnce(() => {
      throw new Error("Failed query, params: Asha, asha@example.com", {
        cause: { code: "08006" },
      });
    });

    const result = await holdSeats(form());

    expect(result).toEqual({ status: "failed" });
    expect(log.mock.calls).toEqual([["Holding Seats failed:", "08006"]]);
  });
});

describe("findHold", () => {
  it("finds nothing for an unknown id", async () => {
    const unknown = "00000000-0000-4000-8000-000000000000";
    expect(await findHold(db, unknown)).toBeNull();
  });
});
