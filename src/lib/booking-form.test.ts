import { describe, expect, it } from "vitest";
import { bookingFormSchema } from "./booking-form";

const valid = {
  sessionId: "0b7e2c1e-6a0f-4a51-9c0e-3f3d6f0a1b2c",
  seats: "2",
  name: "Asha",
  email: "asha@example.com",
  phone: "",
};

describe("bookingFormSchema", () => {
  it("trims text, reads Seats as a number and an empty phone as none", () => {
    expect(
      bookingFormSchema.parse({
        ...valid,
        name: " Asha ",
        email: " asha@example.com ",
      }),
    ).toEqual({ ...valid, seats: 2, phone: null });
  });

  it.each([
    ["seats", "0"],
    ["seats", "5"],
    ["seats", "1.5"],
    ["seats", ""],
    ["name", "a".repeat(101)],
    ["name", "Asha\r\nBcc: b@example.com"],
    ["name", "Asha\u0000"],
    ["email", `${"a".repeat(250)}@example.com`],
    ["phone", "call me"],
  ])("refuses %s %j", (field, value) => {
    const result = bookingFormSchema.safeParse({ ...valid, [field]: value });
    expect(result.error?.issues[0].path).toEqual([field]);
  });

  it("accepts an international phone number", () => {
    const phone = "+91 98200 00000";
    expect(bookingFormSchema.parse({ ...valid, phone }).phone).toBe(phone);
  });
});
