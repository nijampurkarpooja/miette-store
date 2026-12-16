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
import * as schema from "../../../../server/db/schema.ts";
import {
  bookings,
  holds,
  payments,
  rateLimits,
  sessions,
} from "../../../../server/db/schema.ts";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

vi.mock("../../../../server/db/index.ts", () => ({ getDb: () => db }));

const { GET } = await import("./route.ts");

function request(authorization?: string) {
  return new Request("http://localhost/api/cron/schedule-sessions", {
    headers: authorization ? { authorization } : {},
  });
}

beforeEach(async () => {
  await db.delete(bookings);
  await db.delete(payments);
  await db.delete(holds);
  await db.delete(sessions);
  await db.delete(rateLimits);
  vi.stubEnv("CRON_SECRET", "test-secret");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await db.delete(bookings);
  await db.delete(payments);
  await db.delete(holds);
});

afterAll(() => pool.end());

describe("GET /api/cron/schedule-sessions", () => {
  it.each([
    ["no header", undefined],
    ["wrong secret", "Bearer nope"],
    ["wrong scheme", "Basic test-secret"],
  ])("rejects %s with an empty 401", async (_name, header) => {
    const response = await GET(request(header));
    expect(response.status).toBe(401);
    expect(await response.text()).toBe("");
  });

  it("rejects everyone when CRON_SECRET is unset or empty", async () => {
    for (const value of [undefined, ""]) {
      if (value === undefined) vi.stubEnv("CRON_SECRET", undefined);
      else vi.stubEnv("CRON_SECRET", value);
      const response = await GET(request("Bearer "));
      expect(response.status).toBe(401);
    }
  });

  it("syncs, schedules and reports the count with the right secret", async () => {
    const response = await GET(request("Bearer test-secret"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ created: 5 });
    const rows = await db.select().from(sessions);
    expect(rows.some((row) => row.offlineSeats === row.seats)).toBe(true);
    const second = await GET(request("Bearer test-secret"));
    expect(await second.json()).toEqual({ created: 0 });
  });

  it("deletes rate limits from past hours", async () => {
    await db.insert(rateLimits).values({
      key: "past",
      windowStart: new Date(Date.now() - 2 * 60 * 60 * 1000),
    });
    await GET(request("Bearer test-secret"));
    expect(await db.$count(rateLimits)).toBe(0);
  });

  it("deletes unpaid Holds 2 days after they expire and keeps newer or booked ones", async () => {
    const now = new Date("2026-06-03T10:00:00.000Z");
    vi.useFakeTimers({ now, toFake: ["Date"] });
    try {
      await GET(request("Bearer test-secret"));
      const [session] = await db.select().from(sessions);
      const twoDaysAgo = now.getTime() - 2 * 24 * 60 * 60 * 1000;
      const guest = { sessionId: session.id, seats: 1, email: "a@example.com" };
      const [booked] = await db
        .insert(holds)
        .values({ ...guest, name: "Booked", expiresAt: new Date(twoDaysAgo) })
        .returning({ holdId: holds.id });
      const [payment] = await db
        .insert(payments)
        .values({ orderId: "order", amountInPaise: 120000 })
        .returning({ paymentId: payments.id });
      await db
        .insert(bookings)
        .values({ ...booked, ...payment, reference: "MIE-22222" });
      await db.insert(holds).values([
        { ...guest, name: "Due", expiresAt: new Date(twoDaysAgo) },
        { ...guest, name: "Recent", expiresAt: new Date(twoDaysAgo + 1) },
        { ...guest, name: "Active", expiresAt: new Date(now.getTime() + 1) },
      ]);

      const response = await GET(request("Bearer test-secret"));

      expect(response.status).toBe(200);
      const kept = await db.select({ name: holds.name }).from(holds);
      expect(kept.map((hold) => hold.name).sort()).toEqual([
        "Active",
        "Booked",
        "Recent",
      ]);
    } finally {
      vi.useRealTimers();
    }
  });
});
