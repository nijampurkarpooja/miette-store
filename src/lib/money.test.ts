import { describe, expect, it } from "vitest";
import { formatPrice } from "./money.ts";

describe("formatPrice", () => {
  it.each([
    [120000, "₹1,200"],
    [12000000, "₹1,20,000"],
    [120050, "₹1,200.50"],
  ])("formats %i paise as %s", (paise, formatted) => {
    expect(formatPrice(paise)).toBe(formatted);
  });
});
