import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { renderToStaticMarkup } from "react-dom/server";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { syncExperiences } from "@/server/booking/rotation";
import * as schema from "@/server/db/schema";
import { holds, payments, sessions } from "@/server/db/schema";

const MINUTE = 60 * 1000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

vi.mock("@/server/db", () => ({ getDb: () => db }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  useRouter: () => ({ refresh: () => {} }),
}));

const { default: HoldPage } = await import("./page");

async function renderHold(
  expiresInMs: number,
  payment?: { refundId: string | null },
) {
  const startsAt = new Date(Date.now() + 24 * 60 * MINUTE);
  const [session] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 120 * MINUTE),
      priceInPaise: 120000,
      seats: 8,
    })
    .returning({ id: sessions.id });
  const [hold] = await db
    .insert(holds)
    .values({
      sessionId: session.id,
      seats: 2,
      name: "Meera Kulkarni",
      email: "meera@example.com",
      expiresAt: new Date(Date.now() + expiresInMs),
      orderId: "order_1",
    })
    .returning({ id: holds.id });
  if (payment) {
    await db
      .insert(payments)
      .values({ orderId: "order_1", amountInPaise: 240000, ...payment });
  }
  return renderToStaticMarkup(
    await HoldPage({
      params: Promise.resolve({ id: hold.id }),
      searchParams: Promise.resolve({}),
    }),
  );
}

async function clearTables() {
  await db.delete(payments);
  await db.delete(holds);
  await db.delete(sessions);
}

beforeEach(async () => {
  await clearTables();
  await syncExperiences(db);
});

afterEach(clearTables);

afterAll(() => pool.end());

describe("HoldPage", () => {
  it("counts down an active Hold and shows no Guest details", async () => {
    const html = await renderHold(5 * MINUTE);
    expect(html).toContain("holding 2 Seats for you");
    expect(html).toContain("left to pay");
    expect(html).toContain("₹2,400");
    expect(html.replace(/<[^>]+>/g, "")).toContain("Pay ₹2,400");
    expect(html).not.toContain("Try again");
    expect(html).not.toMatch(/meera|kulkarni/i);
  });

  it("offers an ended Hold another try", async () => {
    const html = await renderHold(-1);
    expect(html).toContain("Your Hold has ended");
    expect(html).toContain(
      "If you already paid and don’t see your Booking, contact us.",
    );
    expect(html).toMatch(
      /href="\/experiences\/riso-poster-night#sessions"[^>]*>Try again/,
    );
    expect(html).not.toContain("left to pay");
    expect(html.replace(/<[^>]+>/g, "")).not.toContain("Pay ₹");
  });

  it.each([
    ["rfnd_1", "We’ve refunded ₹2,400"],
    [null, "We still owe you a refund of ₹2,400"],
  ])("tells a late payer about refund %s", async (refundId, notice) => {
    const html = await renderHold(-1, { refundId });
    expect(html).toContain("Your Hold has ended");
    expect(html).toContain(notice);
    expect(html.replace(/<[^>]+>/g, "")).not.toContain("Pay ₹");
  });
});
