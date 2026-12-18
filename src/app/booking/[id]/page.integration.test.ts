import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { payForHold } from "@/server/booking/pay-for-hold";
import { placeHold } from "@/server/booking/place-hold";
import { syncExperiences } from "@/server/booking/rotation";
import * as schema from "@/server/db/schema";
import { bookings, holds, payments, sessions } from "@/server/db/schema";
import { pretendGateway } from "@/server/payments/pretend-gateway";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

vi.mock("@/server/db", () => ({ getDb: () => db }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  redirect: (url: string) => {
    throw new Error(`redirected to ${url}`);
  },
  useRouter: () => ({ refresh: () => {} }),
}));

const { default: BookingPage } = await import("./page");
const { default: HoldPage } = await import("../../hold/[id]/page");

function props(id: string) {
  return {
    params: Promise.resolve({ id }),
    searchParams: Promise.resolve({}),
  };
}

async function clearTables() {
  await db.delete(bookings);
  await db.delete(payments);
  await db.delete(holds);
  await db.delete(sessions);
}

async function book() {
  const startsAt = new Date("2030-12-21T12:30:00.000Z");
  const [session] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt,
      endsAt: new Date("2030-12-21T15:00:00.000Z"),
      priceInPaise: 120000,
      seats: 8,
    })
    .returning({ id: sessions.id });
  const hold = await placeHold(
    db,
    {
      sessionId: session.id,
      seats: 2,
      name: "Meera Kulkarni",
      email: "meera@example.com",
      phone: null,
    },
    new Date(),
  );
  if (hold.status !== "placed") throw new Error(hold.status);
  const result = await payForHold(db, pretendGateway, hold.holdId, {
    clock: () => new Date(),
    isWithinBookingLimit: async () => true,
    isWithinPayCheckLimit: async () => true,
  });
  if (result.status !== "booked") throw new Error(result.status);
  return { holdId: hold.holdId, bookingId: result.bookingId };
}

beforeEach(async () => {
  await clearTables();
  await syncExperiences(db);
});

afterEach(clearTables);

afterAll(() => pool.end());

it("shows a Booking without Guest details", async () => {
  const { bookingId } = await book();
  const html = renderToStaticMarkup(await BookingPage(props(bookingId)));
  expect(html).toContain("You&#x27;re at the table");
  expect(html).toMatch(/MIE-[2-9A-Z]{5}/);
  expect(html).toContain("2 Seats");
  expect(html).toContain("₹2,400");
  expect(html).not.toMatch(/meera|kulkarni/i);
});

it("sends a paid Hold to its Booking, even after the Hold's time", async () => {
  const { holdId, bookingId } = await book();
  const toBooking = `redirected to /booking/${bookingId}`;
  await expect(HoldPage(props(holdId))).rejects.toThrow(toBooking);
  await db.update(holds).set({ expiresAt: new Date(0) });
  await expect(HoldPage(props(holdId))).rejects.toThrow(toBooking);
});

it.each(["not-an-id", "00000000-0000-4000-8000-000000000000"])(
  "shows Page not found for %s",
  async (id) => {
    await expect(BookingPage(props(id))).rejects.toThrow("not found");
  },
);
