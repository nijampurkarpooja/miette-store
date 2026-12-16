"use server";

import { headers } from "next/headers";
import { z } from "zod";
import {
  type BookingFormState,
  bookingFormSchema,
} from "../../lib/booking-form.ts";
import { placeHold } from "../booking/place-hold.ts";
import { getDb } from "../db/index.ts";
import { isWithinHourlyLimit } from "../rate-limit.ts";

const FORM = "hold";
const TRIES_PER_IP = 20;
const TRIES_PER_EMAIL = 5;

async function clientIp(): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",")[0].trim() || "unknown";
}

function errorCode(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const { cause } = error;
  if (typeof cause !== "object" || cause === null) return error.name;
  return "code" in cause ? String(cause.code) : error.name;
}

export async function holdSeats(formData: FormData): Promise<BookingFormState> {
  if (!(formData instanceof FormData)) return { status: "failed" };
  if (formData.get("website")) return { status: "failed" };

  const parsed = bookingFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "invalid",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  const { sessionId, email } = parsed.data;

  try {
    const db = getDb();
    const now = new Date();
    const allowed =
      (await isWithinHourlyLimit(
        db,
        { form: FORM, by: "ip", value: await clientIp(), limit: TRIES_PER_IP },
        now,
      )) &&
      (await isWithinHourlyLimit(
        db,
        { form: FORM, by: "email", value: email, limit: TRIES_PER_EMAIL },
        now,
      ));
    if (!allowed) return { status: "too-many-tries" };

    const result = await placeHold(db, parsed.data, now);
    if (result.status === "placed") {
      return { status: "placed", holdId: result.holdId };
    }
    return {
      status: "not-enough-seats",
      sessionId,
      seatsLeft: result.status === "not-enough-seats" ? result.seatsLeft : 0,
    };
  } catch (error) {
    console.error("Holding Seats failed:", errorCode(error));
    return { status: "failed" };
  }
}
