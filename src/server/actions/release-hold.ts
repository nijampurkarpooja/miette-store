"use server";

import { z } from "zod";
import { endHold } from "../booking/settle-hold.ts";
import { getDb } from "../db/index.ts";
import { errorCode } from "../error-code.ts";

export type ReleaseHoldState = { status: "ended" | "booked" | "failed" };

export async function releaseHold(holdId: string): Promise<ReleaseHoldState> {
  const parsed = z.uuid().safeParse(holdId);
  if (!parsed.success) return { status: "failed" };
  try {
    return await endHold(getDb(), parsed.data, () => new Date());
  } catch (error) {
    console.error("Ending a Hold failed:", errorCode(error));
    return { status: "failed" };
  }
}
