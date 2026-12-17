import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { placeHold } from "../booking/place-hold.ts";
import { syncExperiences } from "../booking/schedule-sessions.ts";
import * as schema from "../db/schema.ts";
import {
  bookings,
  holds,
  payments,
  rateLimits,
  sessions,
} from "../db/schema.ts";
import { isWithinHourlyLimit } from "../rate-limit.ts";

const HOUR = 60 * 60 * 1000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });
const getDb = vi.fn(() => db);
let ip: string;

vi.mock("../db/index.ts", () => ({ getDb }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": ip }),
}));

const { confirmHoldPayment, payHold } = await import("./pay-hold.ts");

async function clearTables() {
  await db.delete(bookings);
  await db.delete(payments);
  await db.delete(holds);
  await db.delete(sessions);
  await db.delete(rateLimits);
}

async function placeHolds(count: number) {
  const startsAt = new Date(Date.now() + 24 * HOUR);
  const [session] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 2 * HOUR),
      priceInPaise: 120000,
      seats: count,
    })
    .returning({ id: sessions.id });
  const holdIds: string[] = [];
  for (let guest = 1; guest <= count; guest++) {
    const result = await placeHold(
      db,
      {
        sessionId: session.id,
        seats: 1,
        name: "Meera",
        email: `guest${guest}@example.com`,
        phone: null,
      },
      new Date(),
    );
    if (result.status !== "placed") throw new Error(result.status);
    holdIds.push(result.holdId);
  }
  return holdIds;
}

beforeEach(async () => {
  vi.useFakeTimers({
    now: new Date("2026-06-01T10:15:00.000Z"),
    toFake: ["Date"],
  });
  vi.stubEnv("PAYMENT_GATEWAY", "pretend");
  ip = "203.0.113.7";
  await clearTables();
  await syncExperiences(db);
  getDb.mockClear();
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await clearTables();
});

afterAll(() => pool.end());

it("refuses an id that isn't a Hold id without reading the database", async () => {
  expect(await payHold("not-an-id")).toEqual({ status: "failed" });
  expect(getDb).not.toHaveBeenCalled();
});

it("refuses a malformed payment without reading the database", async () => {
  const holdId = "00000000-0000-4000-8000-000000000000";
  expect(await confirmHoldPayment(holdId, "pay_1", "nope")).toEqual({
    status: "failed",
  });
  expect(getDb).not.toHaveBeenCalled();
});

it("stops payment checks after 30 from one IP, but still shows a Booking", async () => {
  const [first, ...others] = await placeHolds(2);
  const booked = await payHold(first);
  for (let check = 1; check < 30; check++) {
    await isWithinHourlyLimit(
      db,
      { form: "pay-check", by: "ip", value: ip, limit: 30 },
      new Date(),
    );
  }

  expect(await payHold(others[0])).toEqual({ status: "too-many-tries" });
  expect(await payHold(first)).toEqual(booked);
});

it("stops the 6th Booking in an hour from one IP, but not from another", async () => {
  const holdIds = await placeHolds(6);
  const statuses: string[] = [];
  for (const holdId of holdIds) statuses.push((await payHold(holdId)).status);

  expect(statuses).toEqual([...Array(5).fill("booked"), "too-many-tries"]);
  expect(await db.$count(bookings)).toBe(5);
  expect(await db.$count(payments)).toBe(5);

  ip = "203.0.113.8";
  expect(await payHold(holdIds[5])).toMatchObject({ status: "booked" });
});

it("still shows an existing Booking once the limit is reached", async () => {
  const [first, ...others] = await placeHolds(6);
  const booked = await payHold(first);
  for (const holdId of others) await payHold(holdId);

  expect(booked.status).toBe("booked");
  expect(await payHold(first)).toEqual(booked);
});

it("reports a failure and logs only its code", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  getDb.mockImplementationOnce(() => {
    throw new Error("meera@example.com", { cause: { code: "08006" } });
  });
  expect(await payHold("00000000-0000-4000-8000-000000000000")).toEqual({
    status: "failed",
  });
  expect(log.mock.calls).toEqual([["Paying for a Hold failed:", "08006"]]);
});
