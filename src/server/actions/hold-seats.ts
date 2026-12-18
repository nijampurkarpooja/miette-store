"use server";

import { z } from "zod";
import {
  type BookingFormState,
  bookingFormSchema,
} from "../../lib/booking-form.ts";
import { placeHold } from "../booking/place-hold.ts";
import { clientIp } from "../client-ip.ts";
import { getDb } from "../db/index.ts";
import { errorCode } from "../error-code.ts";
import { isWithinHourlyLimit } from "../rate-limit.ts";

const FORM = "hold";
const TRIES_PER_IP = 20;
const TRIES_PER_EMAIL = 5;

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
    if (result.status === "seat-limit") {
      return { status: "seat-limit", sessionId };
    }
    if (result.status === "not-enough-seats") {
      return { ...result, sessionId };
    }
    return {
      status: "not-enough-seats",
      sessionId,
      seatsLeft: 0,
      sessionStatus: "full",
    };
  } catch (error) {
    console.error("Holding Seats failed:", errorCode(error));
    return { status: "failed" };
  }
}
