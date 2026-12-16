import { describe, expect, it } from "vitest";
import { seatsLabel } from "./session-schema.ts";

describe("seatsLabel", () => {
  it.each([
    [{ seatsLeft: 1, status: "available" }, "1 Seat left"],
    [{ seatsLeft: 5, status: "available" }, "5 Seats left"],
    [{ seatsLeft: 0, status: "waitlist" }, "Waitlist open"],
    [{ seatsLeft: 0, status: "full" }, "Fully booked"],
  ] as const)("labels %o", (session, label) => {
    expect(seatsLabel(session)).toBe(label);
  });
});
