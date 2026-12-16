import { expect, it, vi } from "vitest";

const getDb = vi.fn();
vi.mock("../db/index.ts", () => ({ getDb }));

const { releaseHold } = await import("./release-hold.ts");

it("refuses an id that isn't a Hold id without reading the database", async () => {
  expect(await releaseHold("not-an-id")).toEqual({ status: "failed" });
  expect(getDb).not.toHaveBeenCalled();
});

it("reports a failure and logs only its code", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  getDb.mockImplementationOnce(() => {
    throw new Error("meera@example.com", { cause: { code: "08006" } });
  });
  expect(await releaseHold("00000000-0000-4000-8000-000000000000")).toEqual({
    status: "failed",
  });
  expect(log.mock.calls).toEqual([["Ending a Hold failed:", "08006"]]);
});
