import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  formatSessionDate,
  formatSessionTimes,
  formatTime,
} from "./session-time";

describe("session time", () => {
  it("formats in Asia/Kolkata, crossing midnight UTC", () => {
    expect(formatSessionDate("2026-12-19T20:00:00.000Z")).toMatch(
      /^Sun,? 20 Dec,? 2026$/,
    );
  });

  it("formats the time range with the IST label", () => {
    expect(
      formatSessionTimes(
        "2026-12-19T08:30:00.000Z",
        "2026-12-19T11:00:00.000Z",
      ),
    ).toMatch(/^2:00 pm – 4:30 pm IST$/i);
  });

  it("formats one time with the IST label", () => {
    expect(formatTime("2026-12-19T10:55:00.000Z")).toMatch(/^4:25 pm IST$/i);
  });

  it.each([
    [10 * 60 * 1000, "10:00"],
    [9 * 60 * 1000 + 42_000, "9:42"],
    [5_000, "0:05"],
    [0, "0:00"],
  ])("formats %i ms left as %s", (left, expected) => {
    expect(formatCountdown(left)).toBe(expected);
  });
});
