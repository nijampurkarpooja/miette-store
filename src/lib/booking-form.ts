import { z } from "zod";
import type { SessionStatus } from "./session-schema.ts";

export const MAX_SEATS_PER_HOLD = 4;
export const MAX_SEATS_PER_EMAIL = 4;

export const bookingFormSchema = z.object({
  sessionId: z.uuid("Choose a Session"),
  seats: z.coerce
    .number("Choose how many Seats")
    .int("Choose how many Seats")
    .min(1, "Choose how many Seats")
    .max(
      MAX_SEATS_PER_HOLD,
      `You can book up to ${MAX_SEATS_PER_HOLD} Seats at a time`,
    ),
  name: z
    .string("Enter your name")
    .trim()
    .min(1, "Enter your name")
    .max(100, "Use 100 characters or fewer")
    .regex(/^\P{Cc}*$/u, "Enter your name on one line"),
  email: z
    .string("Enter an email address like you@domain.com")
    .trim()
    .max(254, "Use 254 characters or fewer")
    .pipe(z.email("Enter an email address like you@domain.com")),
  phone: z
    .string("Enter a phone number like +91 98200 00000")
    .trim()
    .regex(
      /^(\+?[\d\s()-]{7,20})?$/,
      "Enter a phone number like +91 98200 00000, or leave it blank",
    )
    .transform((phone) => phone || null),
});

export type BookingField = keyof typeof bookingFormSchema.shape;

export type BookingFormState =
  | { status: "idle" }
  | { status: "placed"; holdId: string }
  | { status: "invalid"; errors: Partial<Record<BookingField, string[]>> }
  | {
      status: "not-enough-seats";
      sessionId: string;
      seatsLeft: number;
      sessionStatus: SessionStatus;
    }
  | { status: "seat-limit"; sessionId: string }
  | { status: "too-many-tries" }
  | { status: "failed" };
