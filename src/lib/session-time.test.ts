import { describe, expect, it } from "vitest";
import { formatSessionDate, formatSessionTimes } from "./session-time";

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
});
