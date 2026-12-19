import { randomUUID } from "node:crypto";
import * as timers from "node:timers/promises";
import { eq } from "drizzle-orm";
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
import * as schema from "../db/schema.ts";
import { bookings, holds, payments, sessions } from "../db/schema.ts";
import type { PaymentGateway } from "../payments/gateway.ts";
import { pretendGateway } from "../payments/pretend-gateway.ts";
import { createBookingReference } from "./booking-reference.ts";
import { confirmCheckout } from "./confirm-checkout.ts";
import { findBooking } from "./find-booking.ts";
import { lockSessionOfHold } from "./lock-session.ts";
import { adjustOfflineSeats } from "./offline-seats.ts";
import { payForHold } from "./pay-for-hold.ts";
import { HOLD_DURATION_MS, placeHold } from "./place-hold.ts";
import { syncExperiences } from "./rotation.ts";
import { seatsOf } from "./seat-ledger.ts";
import { deleteAbandonedHolds, endHold } from "./settle-hold.ts";
import { listUpcomingSessions } from "./upcoming-sessions.ts";

vi.mock("./booking-reference.ts", { spy: true });
vi.mock("node:timers/promises", { spy: true });

const NOW = new Date("2026-06-01T10:00:00.000Z");
const EXPIRY = new Date(NOW.getTime() + HOLD_DURATION_MS);
const DAY = 24 * 60 * 60 * 1000;
const ATTEMPTS = 10;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: ATTEMPTS + 5,
});
const db = drizzle(pool, { schema, casing: "snake_case" });

async function insertSession(seats = 8) {
  const startsAt = new Date(NOW.getTime() + DAY);
  const [row] = await db
    .insert(sessions)
    .values({
      experienceId: "exp_riso_poster",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 60 * 60 * 1000),
      priceInPaise: 120000,
      seats,
    })
    .returning({ id: sessions.id });
  return row.id;
}

function hold(
  sessionId: string,
  seats: number,
  email = `${randomUUID()}@example.com`,
) {
  return placeHold(
    db,
    {
      sessionId,
      seats,
      name: "Meera",
      email,
      phone: null,
    },
    NOW,
  );
}

async function placedHold(sessionId: string, seats: number, email?: string) {
  const result = await hold(sessionId, seats, email);
  if (result.status !== "placed") throw new Error(result.status);
  return result.holdId;
}

const withinLimit = async () => true;

function rules(clock: () => Date, isWithinBookingLimit = withinLimit) {
  return { clock, isWithinBookingLimit, isWithinPayCheckLimit: withinLimit };
}

function pay(holdId: string, at = NOW, gateway = pretendGateway) {
  return payForHold(
    db,
    gateway,
    holdId,
    rules(() => at),
  );
}

const unpaid: PaymentGateway = {
  ...pretendGateway,
  isPaid: async () => false,
  isCheckoutSignature: (orderId, paymentId, signature) =>
    signature === `${orderId}|${paymentId}`,
};

async function orderOf(holdId: string, gateway = unpaid, at = NOW) {
  const result = await pay(holdId, at, gateway);
  if (result.status !== "pay") throw new Error(result.status);
  return result;
}

const paid: PaymentGateway = { ...unpaid, isPaid: async () => true };

function checkout(holdId: string, signature: string, at = NOW, gateway = paid) {
  return confirmCheckout(
    db,
    gateway,
    { holdId, paymentId: "pay_1", signature },
    () => at,
  );
}

async function waitForLockWaiters(waiters: number) {
  const deadline = Date.now() + 4000;
  for (;;) {
    const { rows } = await pool.query(
      `select count(*)::int as waiting from pg_stat_activity
       where datname = current_database() and wait_event_type = 'Lock'`,
    );
    if (rows[0].waiting >= waiters) return;
    if (Date.now() > deadline) throw new Error("Timed out waiting for locks");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

async function whileSessionIsLocked(
  sessionId: string,
  waiters: number,
  act: () => Promise<unknown>[],
  beforeRelease = () => {},
) {
  const blocker = await pool.connect();
  try {
    await blocker.query("begin");
    await blocker.query("select id from sessions where id = $1 for update", [
      sessionId,
    ]);
    const attempts = Promise.all(act());
    await waitForLockWaiters(waiters);
    beforeRelease();
    await blocker.query("commit");
    return await attempts;
  } finally {
    blocker.release();
  }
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
});

afterEach(clearTables);

afterAll(() => pool.end());

describe("payForHold", () => {
  it("turns a Hold into a Booking with the amount paid and no Guest details", async () => {
    const holdId = await placedHold(await insertSession(), 2);

    const result = await pay(holdId);

    expect(result).toEqual({ status: "booked", bookingId: expect.any(String) });
    if (result.status !== "booked") return;
    expect(await findBooking(db, result.bookingId)).toEqual({
      reference: expect.stringMatching(/^MIE-[2-9A-Z]{5}$/),
      seats: 2,
      amountInPaise: 240000,
      startsAt: new Date(NOW.getTime() + DAY),
      endsAt: expect.any(Date),
      experienceTitle: expect.any(String),
    });
    expect(await db.select().from(payments)).toEqual([
      {
        id: expect.any(String),
        orderId: expect.stringMatching(/^pretend_/),
        amountInPaise: 240000,
        refundId: null,
        createdAt: expect.any(Date),
      },
    ]);
  });

  it("makes exactly 2 Bookings when 10 Guests book the last 2 Seats at once", async () => {
    const sessionId = await insertSession(2);

    const results = await Promise.all(
      Array.from({ length: ATTEMPTS }, async () => {
        const held = await hold(sessionId, 1);
        return held.status === "placed" ? pay(held.holdId) : held;
      }),
    );

    expect(results.filter(({ status }) => status === "booked")).toHaveLength(2);
    expect(await db.$count(bookings)).toBe(2);
    expect(await db.$count(payments)).toBe(2);
    expect((await seatsOf(db, sessionId, EXPIRY))?.seatsLeft).toBe(0);
  });

  it("makes 1 Booking and 1 payment when one Hold is paid 10 times at once", async () => {
    const sessionId = await insertSession();
    const holdId = await placedHold(sessionId, 2);

    const results = await whileSessionIsLocked(sessionId, ATTEMPTS, () =>
      Array.from({ length: ATTEMPTS }, () => pay(holdId)),
    );

    const [booking] = await db.select().from(bookings);
    expect(results).toEqual(
      Array(ATTEMPTS).fill({ status: "booked", bookingId: booking.id }),
    );
    expect(await db.$count(bookings)).toBe(1);
    expect(await db.$count(payments)).toBe(1);
  });

  it("returns the same Booking without another order, even after the Hold's time", async () => {
    const holdId = await placedHold(await insertSession(), 1);
    const first = await pay(holdId);
    const createOrder = vi.fn(pretendGateway.createOrder);

    const second = await pay(holdId, new Date(EXPIRY.getTime() + DAY), {
      ...pretendGateway,
      createOrder,
    });

    expect(second).toEqual(first);
    expect(createOrder).not.toHaveBeenCalled();
  });

  it("accepts payment until the Hold's last millisecond and refuses it after", async () => {
    const sessionId = await insertSession();
    const inTime = await placedHold(sessionId, 1);
    const late = await placedHold(sessionId, 1);

    expect(await pay(inTime, new Date(EXPIRY.getTime() - 1))).toMatchObject({
      status: "booked",
    });
    expect(await pay(late, EXPIRY)).toEqual({ status: "hold-ended" });
    expect(await db.$count(payments)).toBe(1);
  });

  it("books a Hold that ends while its payment waits for the Session", async () => {
    const sessionId = await insertSession();
    const holdId = await placedHold(sessionId, 1);
    let now = NOW;

    const results = await whileSessionIsLocked(
      sessionId,
      1,
      () => [
        payForHold(
          db,
          pretendGateway,
          holdId,
          rules(() => now),
        ),
      ],
      () => {
        now = EXPIRY;
      },
    );

    expect(results).toMatchObject([{ status: "booked" }]);
  });

  it("keeps the Hold and stores nothing when the payment fails", async () => {
    const sessionId = await insertSession();
    const holdId = await placedHold(sessionId, 3);

    expect(await pay(holdId, NOW, unpaid)).toMatchObject({ status: "pay" });
    expect(await db.$count(bookings)).toBe(0);
    expect(await db.$count(payments)).toBe(0);
    expect((await seatsOf(db, sessionId, NOW))?.seatsLeft).toBe(5);
    expect(await pay(holdId)).toMatchObject({ status: "booked" });
  });

  it("creates no order once the Booking limit is reached", async () => {
    const holdId = await placedHold(await insertSession(), 1);
    const createOrder = vi.fn(pretendGateway.createOrder);

    const result = await payForHold(
      db,
      { ...pretendGateway, createOrder },
      holdId,
      rules(
        () => NOW,
        async () => false,
      ),
    );

    expect(result).toEqual({ status: "too-many-tries" });
    expect(createOrder).not.toHaveBeenCalled();
  });

  it("refuses an unknown Hold", async () => {
    expect(await pay("00000000-0000-4000-8000-000000000000")).toEqual({
      status: "hold-ended",
    });
  });

  it("picks another reference when one is already used", async () => {
    const sessionId = await insertSession();
    const reference = vi.mocked(createBookingReference);
    reference
      .mockReturnValueOnce("MIE-22222")
      .mockReturnValueOnce("MIE-22222")
      .mockReturnValueOnce("MIE-33333");

    await pay(await placedHold(sessionId, 1));
    await pay(await placedHold(sessionId, 1));

    const stored = await db
      .select({ reference: bookings.reference })
      .from(bookings);
    expect(stored.map((row) => row.reference).sort()).toEqual([
      "MIE-22222",
      "MIE-33333",
    ]);
  });
});

describe("paying through Checkout", () => {
  it("keeps one order per Hold, with the time left to pay it", async () => {
    const holdId = await placedHold(await insertSession(), 2);
    const createOrder = vi.fn(unpaid.createOrder);
    const gateway = { ...unpaid, createOrder };

    const first = await orderOf(holdId, gateway);
    const second = await orderOf(
      holdId,
      gateway,
      new Date(EXPIRY.getTime() - 90_500),
    );

    expect(first).toMatchObject({ amountInPaise: 240000, secondsLeft: 570 });
    expect(second).toMatchObject({ orderId: first.orderId, secondsLeft: 60 });
    expect(createOrder).toHaveBeenCalledOnce();
  });

  it("gives 10 tries at once the same order", async () => {
    const holdId = await placedHold(await insertSession(), 1);

    const orders = await Promise.all(
      Array.from({ length: ATTEMPTS }, () => orderOf(holdId)),
    );

    expect(new Set(orders.map(({ orderId }) => orderId)).size).toBe(1);
  });

  it("books on a signature for the Hold's own order, once", async () => {
    const holdId = await placedHold(await insertSession(), 1);
    const { orderId } = await orderOf(holdId);

    const first = await checkout(holdId, `${orderId}|pay_1`);
    const second = await checkout(holdId, `${orderId}|pay_1`, EXPIRY);

    expect(first).toMatchObject({ status: "booked" });
    expect(second).toEqual(first);
    expect(await db.$count(payments)).toBe(1);
  });

  it("stores nothing for a wrong signature or a Hold with no order", async () => {
    const sessionId = await insertSession();
    const ordered = await placedHold(sessionId, 1);
    const unordered = await placedHold(sessionId, 1);
    await orderOf(ordered);

    for (const holdId of [ordered, unordered]) {
      expect(await checkout(holdId, "order_other|pay_1")).toEqual({
        status: "not-paid",
      });
    }
    expect(await db.$count(payments)).toBe(0);
  });

  it("books nothing for a signed payment Razorpay hasn't taken", async () => {
    const holdId = await placedHold(await insertSession(), 1);
    const { orderId } = await orderOf(holdId);

    expect(await checkout(holdId, `${orderId}|pay_1`, NOW, unpaid)).toEqual({
      status: "confirming",
    });
    expect(await db.$count(payments)).toBe(0);
  });

  it("opens no Checkout in the last 30 seconds of a Hold", async () => {
    const holdId = await placedHold(await insertSession(), 1);

    expect(
      await pay(holdId, new Date(EXPIRY.getTime() - 30_000), unpaid),
    ).toEqual({ status: "hold-ending" });
  });

  it("books a Hold whose order was paid but never confirmed", async () => {
    const holdId = await placedHold(await insertSession(), 1);
    const { orderId } = await orderOf(holdId);

    expect(await pay(holdId)).toMatchObject({ status: "booked" });
    const [stored] = await db.select().from(payments);
    expect(stored.orderId).toBe(orderId);
  });
});

describe("one email and one Session", () => {
  const email = "meera@example.com";

  it("refuses more than 4 Seats across Bookings, whatever the letter case", async () => {
    const sessionId = await insertSession();
    await pay(await placedHold(sessionId, 3, email));

    for (const at of [NOW, EXPIRY]) {
      const result = await placeHold(
        db,
        {
          sessionId,
          seats: 2,
          name: "Meera",
          email: "MEERA@Example.com",
          phone: null,
        },
        at,
      );
      expect(result).toEqual({ status: "seat-limit" });
    }
    expect(await db.$count(holds)).toBe(1);
    expect(await hold(sessionId, 1, email)).toMatchObject({ status: "placed" });
  });

  it("allows another email or another Session", async () => {
    const sessionId = await insertSession();
    await pay(await placedHold(sessionId, 4, email));
    const [other] = await db
      .insert(sessions)
      .values({
        experienceId: "exp_riso_poster",
        startsAt: new Date(NOW.getTime() + 2 * DAY),
        endsAt: new Date(NOW.getTime() + 3 * DAY),
        priceInPaise: 120000,
        seats: 8,
      })
      .returning({ id: sessions.id });

    expect(await hold(sessionId, 4, "asha@example.com")).toMatchObject({
      status: "placed",
    });
    expect(await hold(other.id, 4, email)).toMatchObject({ status: "placed" });
  });

  it("counts unpaid Holds until they end, and never ends them", async () => {
    const sessionId = await insertSession();
    const first = await placedHold(sessionId, 3, email);

    expect(await hold(sessionId, 2, email.toUpperCase())).toEqual({
      status: "seat-limit",
    });
    const second = await placedHold(sessionId, 1, email);
    expect(await pay(first)).toMatchObject({ status: "booked" });
    expect(await pay(second)).toMatchObject({ status: "booked" });
  });

  it("allows 4 Seats again once an unpaid Hold runs out", async () => {
    const sessionId = await insertSession();
    const guest = { sessionId, seats: 4, name: "Meera", email, phone: null };
    await placeHold(db, guest, NOW);

    const justBefore = new Date(EXPIRY.getTime() - 1);
    expect(await placeHold(db, guest, justBefore)).toEqual({
      status: "seat-limit",
    });
    expect(await placeHold(db, guest, EXPIRY)).toMatchObject({
      status: "placed",
    });
  });

  it("counts the email's own booked Seats when a Session is full", async () => {
    const sessionId = await insertSession(4);
    await pay(await placedHold(sessionId, 3, email));
    await pay(await placedHold(sessionId, 1));

    expect(await hold(sessionId, 1, email)).toEqual({
      status: "not-enough-seats",
      seatsLeft: 0,
      sessionStatus: "waitlist",
    });
    expect(await hold(sessionId, 2, email)).toEqual({ status: "seat-limit" });
  });

  it("never books more than 4 Seats when Holds and payments race", async () => {
    const sessionId = await insertSession(40);
    const first = await placedHold(sessionId, 4, email);

    await whileSessionIsLocked(sessionId, ATTEMPTS, () => [
      pay(first),
      ...Array.from({ length: ATTEMPTS - 1 }, async () => {
        const held = await hold(sessionId, 4, email);
        return held.status === "placed" ? pay(held.holdId) : held;
      }),
    ]);

    expect(await db.$count(bookings)).toBe(1);
    expect((await seatsOf(db, sessionId, NOW))?.seatsLeft).toBe(36);
  });
});

describe("a payment after the Hold ended", () => {
  const email = "meera@example.com";

  async function orderedHold(sessionId: string, seats: number, by?: string) {
    const holdId = await placedHold(sessionId, seats, by);
    const { orderId } = await orderOf(holdId);
    const refund = vi.fn(pretendGateway.refund);
    const gateway = { ...paid, refund };
    return {
      holdId,
      orderId,
      refund,
      payLate: (at = EXPIRY) =>
        checkout(holdId, `${orderId}|pay_1`, at, gateway),
    };
  }

  it("books it while the Seats are still free", async () => {
    const sessionId = await insertSession(4);
    const late = await orderedHold(sessionId, 4);

    expect(await late.payLate()).toMatchObject({ status: "booked" });
    expect((await seatsOf(db, sessionId, EXPIRY))?.seatsLeft).toBe(0);
    expect(late.refund).not.toHaveBeenCalled();
  });

  it("books nothing once another Hold has the Seats", async () => {
    const sessionId = await insertSession(4);
    const late = await orderedHold(sessionId, 2);
    const guest = { sessionId, seats: 3, name: "Asha", phone: null };
    await placeHold(db, { ...guest, email: "asha@example.com" }, EXPIRY);

    expect(await late.payLate()).toEqual({ status: "refunded" });
    expect(await db.$count(bookings)).toBe(0);
  });

  it("books nothing once Offline Seats have taken them", async () => {
    const sessionId = await insertSession(4);
    const late = await orderedHold(sessionId, 2);
    await db.update(sessions).set({ offlineSeats: 3 });

    expect(await late.payLate()).toEqual({ status: "refunded" });
  });

  it("books nothing once the Session has started", async () => {
    const late = await orderedHold(await insertSession(), 1);

    expect(await late.payLate(new Date(NOW.getTime() + DAY))).toEqual({
      status: "refunded",
    });
  });

  it("books nothing that would take one email past 4 Seats", async () => {
    const sessionId = await insertSession();
    const late = await orderedHold(sessionId, 2, email);
    const again = { sessionId, seats: 3, name: "Meera", phone: null, email };
    await placeHold(db, again, EXPIRY);

    expect(await late.payLate()).toEqual({ status: "refunded" });
  });

  async function refused() {
    const sessionId = await insertSession(4);
    const late = await orderedHold(sessionId, 2);
    await db.update(sessions).set({ offlineSeats: 4 });
    return late;
  }

  it("refunds once and records it, however often it is confirmed", async () => {
    const late = await refused();
    await late.payLate();
    await db.update(sessions).set({ offlineSeats: 0 });

    expect(await late.payLate()).toEqual({ status: "refunded" });
    expect(late.refund.mock.calls).toEqual([[late.orderId]]);
    expect(await db.$count(bookings)).toBe(0);
    expect(await db.select().from(payments)).toMatchObject([
      {
        orderId: late.orderId,
        amountInPaise: 240000,
        refundId: expect.stringMatching(/^pretend_refund_/),
      },
    ]);
  });

  it("keeps a failed refund due and tries it again", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const late = await refused();
    late.refund.mockRejectedValueOnce(new Error("down"));

    expect(await late.payLate()).toEqual({
      status: "refund-due",
      canRetry: true,
    });
    expect(await db.select().from(payments)).toMatchObject([
      { refundId: null },
    ]);
    expect(await late.payLate()).toEqual({ status: "refunded" });
    expect(late.refund).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });

  it("gives up on a refund call that hangs", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const late = await refused();
    late.refund.mockReturnValueOnce(new Promise(() => {}));
    vi.mocked(timers.setTimeout).mockResolvedValueOnce(null);

    expect(await late.payLate()).toEqual({
      status: "refund-due",
      canRetry: true,
    });
    expect(log.mock.calls).toEqual([
      ["A refund is still due:", "refund-timeout", late.orderId],
    ]);
    log.mockRestore();
  });

  it("refunds once when 10 confirmations arrive at once", async () => {
    const late = await refused();

    const results = await Promise.all(
      Array.from({ length: ATTEMPTS }, () => late.payLate()),
    );

    expect(results).toEqual(Array(ATTEMPTS).fill({ status: "refunded" }));
    expect(late.refund).toHaveBeenCalledOnce();
    expect(await db.$count(payments)).toBe(1);
  });

  it("keeps a Hold through the cleanup until its refund is made", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const late = await refused();
    late.refund.mockRejectedValueOnce(new Error("down"));
    await late.payLate();
    const later = new Date(NOW.getTime() + 3 * DAY);

    await deleteAbandonedHolds(db, later);
    expect(await db.$count(holds, eq(holds.id, late.holdId))).toBe(1);

    await late.payLate();
    await deleteAbandonedHolds(db, later);
    expect(await db.$count(holds, eq(holds.id, late.holdId))).toBe(0);
    vi.restoreAllMocks();
  });

  it("settles a paid order when the Guest presses Pay again", async () => {
    const late = await refused();

    expect(await pay(late.holdId, EXPIRY)).toEqual({ status: "refunded" });
  });
});

describe("endHold", () => {
  const end = (holdId: string) => endHold(db, holdId, () => NOW);

  it("frees only that Hold's Seats and stops it being paid", async () => {
    const sessionId = await insertSession(4);
    const email = "meera@example.com";
    const first = await placedHold(sessionId, 3, email);
    const second = await placedHold(sessionId, 1, email);

    expect(await end(first)).toEqual({ status: "ended" });

    expect((await seatsOf(db, sessionId, NOW))?.seatsLeft).toBe(3);
    expect(await pay(first)).toEqual({ status: "hold-ended" });
    expect(await pay(second)).toMatchObject({ status: "booked" });
    expect(await hold(sessionId, 3, email)).toMatchObject({ status: "placed" });
  });

  it("leaves a Booking alone", async () => {
    const sessionId = await insertSession(4);
    const holdId = await placedHold(sessionId, 2);
    const booked = await pay(holdId);

    expect(await end(holdId)).toEqual({ status: "booked" });
    expect(await pay(holdId)).toEqual(booked);
    expect((await seatsOf(db, sessionId, NOW))?.seatsLeft).toBe(2);
  });

  it("keeps the time of a Hold that has already ended", async () => {
    const holdId = await placedHold(await insertSession(), 2);
    expect(await endHold(db, holdId, () => EXPIRY)).toEqual({
      status: "ended",
    });
    const [stored] = await db.select().from(holds);
    expect(stored.expiresAt).toEqual(EXPIRY);
  });

  it("leaves the Booking when payment gets the lock first", async () => {
    const sessionId = await insertSession(4);
    const holdId = await placedHold(sessionId, 4);

    const [paid, ended] = await whileSessionIsLocked(sessionId, 2, () => [
      pay(holdId),
      waitForLockWaiters(1).then(() => end(holdId)),
    ]);

    expect(paid).toMatchObject({ status: "booked" });
    expect(ended).toEqual({ status: "booked" });
    expect((await seatsOf(db, sessionId, NOW))?.seatsLeft).toBe(0);
  });

  it("still books a payment that lands after the Hold was ended, if Seats are free", async () => {
    const sessionId = await insertSession(4);
    const holdId = await placedHold(sessionId, 4);

    const [ended, paid] = await whileSessionIsLocked(sessionId, 2, () => [
      end(holdId),
      waitForLockWaiters(1).then(() => pay(holdId)),
    ]);

    expect(ended).toEqual({ status: "ended" });
    expect(paid).toMatchObject({ status: "booked" });
    expect((await seatsOf(db, sessionId, NOW))?.seatsLeft).toBe(0);
  });

  it("answers for a finished Hold without waiting for the Session lock", async () => {
    const sessionId = await insertSession();
    const booked = await placedHold(sessionId, 1);
    await pay(booked);
    const ended = await placedHold(sessionId, 1);
    await end(ended);

    await db.transaction(async (tx) => {
      await lockSessionOfHold(tx, booked);
      expect(await end(booked)).toEqual({ status: "booked" });
      expect(await end(ended)).toEqual({ status: "ended" });
    });
  });
});

describe("Seats taken by Bookings", () => {
  it("counts a Booking once, before and after its Hold's time", async () => {
    const sessionId = await insertSession();
    await pay(await placedHold(sessionId, 3));

    for (const at of [NOW, EXPIRY]) {
      expect((await seatsOf(db, sessionId, at))?.seatsLeft).toBe(5);
      const [listed] = await listUpcomingSessions(db, at);
      expect(listed.seatsLeft).toBe(5);
    }
  });

  it("leaves booked Seats out of Offline Seats", async () => {
    const sessionId = await insertSession(4);
    await pay(await placedHold(sessionId, 3));

    await adjustOfflineSeats(db, EXPIRY, () => 0);

    const [session] = await db.select().from(sessions);
    expect(session.offlineSeats).toBe(1);
    expect((await seatsOf(db, sessionId, EXPIRY))?.seatsLeft).toBe(0);
  });
});
