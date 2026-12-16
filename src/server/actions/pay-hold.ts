"use server";

import { z } from "zod";
import { payForHold } from "../booking/pay-for-hold.ts";
import { getDb } from "../db/index.ts";
import { errorCode } from "../error-code.ts";
import { pretendGateway } from "../payments/pretend-gateway.ts";

export type PayHoldState =
  | { status: "booked"; bookingId: string }
  | { status: "hold-ended" }
  | { status: "failed" };

export async function payHold(holdId: string): Promise<PayHoldState> {
  const parsed = z.uuid().safeParse(holdId);
  if (!parsed.success) return { status: "failed" };
  try {
    const result = await payForHold(
      getDb(),
      pretendGateway,
      parsed.data,
      () => new Date(),
    );
    return result.status === "not-paid" ? { status: "failed" } : result;
  } catch (error) {
    console.error("Paying for a Hold failed:", errorCode(error));
    return { status: "failed" };
  }
}
