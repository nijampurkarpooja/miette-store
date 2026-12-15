import { describe, expect, it } from "vitest";
import { planSessionStarts, startOfIstWeek } from "./rotation-slots.ts";

describe("startOfIstWeek", () => {
  it("returns Monday 00:00 IST, which is Sunday 18:30 UTC", () => {
    expect(startOfIstWeek(new Date("2026-06-03T10:00:00Z"))).toBe(
      Date.parse("2026-05-31T18:30:00Z"),
    );
  });

  it("keeps late Sunday evening IST in the same week", () => {
    expect(startOfIstWeek(new Date("2026-06-07T18:00:00Z"))).toBe(
      Date.parse("2026-05-31T18:30:00Z"),
    );
  });
});

describe("planSessionStarts", () => {
  const now = new Date("2026-06-03T10:00:00Z");

  it("uses the remaining slots of the current week first", () => {
    const [first] = planSessionStarts(null, now, 1, () => 0);
    expect(first.toISOString()).toBe("2026-06-05T13:30:00.000Z");
  });

  it("moves to the next week when the current week has no slot left", () => {
    const sundayNight = new Date("2026-06-07T12:00:00Z");
    const [first] = planSessionStarts(null, sundayNight, 1, () => 0);
    expect(first.toISOString()).toBe("2026-06-12T13:30:00.000Z");
  });

  it("skips to next week when the latest Session was earlier this week", () => {
    const latest = new Date("2026-06-05T13:30:00Z");
    const afterIt = new Date("2026-06-06T04:30:00Z");
    const starts = planSessionStarts(latest, afterIt, 2, () => 0);
    expect(starts.map((start) => start.toISOString())).toEqual([
      "2026-06-12T13:30:00.000Z",
      "2026-06-19T13:30:00.000Z",
    ]);
  });

  it("excludes a slot that starts exactly now", () => {
    const atFriday = new Date("2026-06-05T13:30:00Z");
    const [first] = planSessionStarts(null, atFriday, 1, () => 0);
    expect(first.toISOString()).toBe("2026-06-06T08:30:00.000Z");
  });

  it("puts each new Session in the week after the latest one", () => {
    const latest = new Date("2026-06-13T08:30:00Z");
    const starts = planSessionStarts(latest, now, 2, () => 0.99);
    expect(starts.map((start) => start.toISOString())).toEqual([
      "2026-06-21T05:30:00.000Z",
      "2026-06-28T05:30:00.000Z",
    ]);
  });
});
