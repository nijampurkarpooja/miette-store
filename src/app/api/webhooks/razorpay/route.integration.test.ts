import { createHmac } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { confirmCheckout } from "../../../../server/booking/confirm-checkout.ts";
import { payForHold } from "../../../../server/booking/pay-for-hold.ts";
import { placeHold } from "../../../../server/booking/place-hold.ts";
import { syncExperiences } from "../../../../server/booking/rotation.ts";
import * as schema from "../../../../server/db/schema.ts";
import {
  bookings,
  holds,
  payments,
  sessions,
} from "../../../../server/db/schema.ts";
import type { PaymentGateway } from "../../../../server/payments/gateway.ts";
import { pretendGateway } from "../../../../server/payments/pretend-gateway.ts";

const SECRET = "webhook-secret";
const AMOUNT = 240000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

vi.mock("../../../../server/db/index.ts", () => ({ getDb: () => db }));

const { POST } = await import("./route.ts");

const unpaid: PaymentGateway = { ...pretendGateway, isPaid: async () => false };

async function orderedHold() {
  const [session] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt: new Date("2030-12-21T12:30:00.000Z"),
      endsAt: new Date("2030-12-21T15:00:00.000Z"),
      priceInPaise: AMOUNT / 2,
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
  const result = await payForHold(db, unpaid, hold.holdId, {
    clock: () => new Date(),
    isWithinBookingLimit: async () => true,
    isWithinPayCheckLimit: async () => true,
  });
  if (result.status !== "pay") throw new Error(result.status);
  return { holdId: hold.holdId, orderId: result.orderId };
}

function orderPaid(orderId: string, amountPaid = AMOUNT) {
  return JSON.stringify({
    event: "order.paid",
    payload: { order: { entity: { id: orderId, amount_paid: amountPaid } } },
  });
}

function send(body: string, secret = SECRET) {
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  return POST(
    new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      headers: { "x-razorpay-signature": signature },
      body,
    }),
  );
}

async function clearTables() {
  await db.delete(bookings);
  await db.delete(payments);
  await db.delete(holds);
  await db.delete(sessions);
}

beforeEach(async () => {
  await clearTables();
  await syncExperiences(db);
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("PAYMENT_GATEWAY", "pretend");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await clearTables();
  await pool.end();
});

it("confirms the Booking when the tab was closed after paying", async () => {
  const { holdId, orderId } = await orderedHold();

  expect((await send(orderPaid(orderId))).status).toBe(200);

  const [booking] = await db.select().from(bookings);
  expect(booking.holdId).toBe(holdId);
  const [payment] = await db.select().from(payments);
  expect(payment).toMatchObject({ orderId, amountInPaise: AMOUNT });
});

it("changes nothing when the same event arrives again", async () => {
  const { orderId } = await orderedHold();
  await send(orderPaid(orderId));
  const before = await db.select().from(bookings);

  expect((await send(orderPaid(orderId))).status).toBe(200);
  expect(await db.select().from(bookings)).toEqual(before);
  expect(await db.$count(payments)).toBe(1);
});

it("books once when the webhook and the browser arrive together", async () => {
  const { holdId, orderId } = await orderedHold();
  const gateway = { ...pretendGateway, isCheckoutSignature: () => true };

  await Promise.all([
    send(orderPaid(orderId)),
    confirmCheckout(
      db,
      gateway,
      { holdId, paymentId: "pay_1", signature: "" },
      () => new Date(),
    ),
  ]);

  expect(await db.$count(bookings)).toBe(1);
  expect(await db.$count(payments)).toBe(1);
});

it("rejects a bad signature", async () => {
  const { orderId } = await orderedHold();

  expect((await send(orderPaid(orderId), "someone-else")).status).toBe(401);
  expect(await db.$count(bookings)).toBe(0);
});

it("ignores other events", async () => {
  const { orderId } = await orderedHold();
  const body = orderPaid(orderId).replace("order.paid", "payment.authorized");

  expect((await send(body)).status).toBe(200);
  expect(await db.$count(bookings)).toBe(0);
});

it.each([
  ["an unknown order", "order_unknown", AMOUNT, "unknown-order"],
  ["a different amount", null, 100, "wrong-amount"],
])("books nothing for %s", async (_case, otherOrderId, amount, outcome) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { orderId } = await orderedHold();
  const sent = otherOrderId ?? orderId;

  expect((await send(orderPaid(sent, amount))).status).toBe(200);
  expect(await db.$count(bookings)).toBe(0);
  expect(log.mock.calls).toEqual([
    ["A paid order got no Booking:", outcome, sent],
  ]);
});

it("books a payment that lands after its Hold ended", async () => {
  const { orderId } = await orderedHold();
  await db.update(holds).set({ expiresAt: new Date(0) });

  expect((await send(orderPaid(orderId))).status).toBe(200);
  expect(await db.$count(bookings)).toBe(1);
});

async function refusedOrder() {
  const { orderId } = await orderedHold();
  await db.update(holds).set({ expiresAt: new Date(0) });
  await db.update(sessions).set({ offlineSeats: 8 });
  return orderId;
}

it("refunds a late payment whose Seats are gone, once", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const refund = vi.spyOn(pretendGateway, "refund");
  const orderId = await refusedOrder();

  expect((await send(orderPaid(orderId))).status).toBe(200);
  expect((await send(orderPaid(orderId))).status).toBe(200);
  expect(refund.mock.calls).toEqual([[orderId]]);
  expect(await db.$count(bookings)).toBe(0);
  expect(log).not.toHaveBeenCalled();
});

it("asks Razorpay to retry while a refund is due", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(pretendGateway, "refund").mockRejectedValueOnce(
    new Error("down", { cause: { code: 502 } }),
  );
  const orderId = await refusedOrder();

  expect((await send(orderPaid(orderId))).status).toBe(500);
  expect((await send(orderPaid(orderId))).status).toBe(200);
  expect(log.mock.calls).toEqual([["A refund is still due:", "502", orderId]]);
});

it("stops Razorpay retrying a refund that can never succeed", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(pretendGateway, "refund").mockRejectedValueOnce(
    new Error("no", { cause: { code: "refund-failed" } }),
  );
  const orderId = await refusedOrder();

  expect((await send(orderPaid(orderId))).status).toBe(200);
});

it("asks Razorpay to retry when the secret is missing", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "");

  expect((await send(orderPaid("order_1"), "")).status).toBe(500);
});
