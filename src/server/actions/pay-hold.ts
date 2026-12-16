"use server";

import { z } from "zod";
import { payForHold } from "../booking/pay-for-hold.ts";
import { clientIp } from "../client-ip.ts";
import { getDb } from "../db/index.ts";
import { errorCode } from "../error-code.ts";
import { pretendGateway } from "../payments/pretend-gateway.ts";
import { isWithinHourlyLimit } from "../rate-limit.ts";

const BOOKING_TRIES_PER_IP = 5;

export type PayHoldState =
  | { status: "booked"; bookingId: string }
  | { status: "hold-ended" }
  | { status: "too-many-tries" }
  | { status: "failed" };

export async function payHold(holdId: string): Promise<PayHoldState> {
  const parsed = z.uuid().safeParse(holdId);
  if (!parsed.success) return { status: "failed" };
  try {
    const db = getDb();
    const ip = await clientIp();
    const result = await payForHold(
      db,
      pretendGateway,
      parsed.data,
      () => new Date(),
      () =>
        isWithinHourlyLimit(
          db,
          { form: "pay", by: "ip", value: ip, limit: BOOKING_TRIES_PER_IP },
          new Date(),
        ),
    );
    return result.status === "not-paid" ? { status: "failed" } : result;
  } catch (error) {
    console.error("Paying for a Hold failed:", errorCode(error));
    return { status: "failed" };
  }
}
