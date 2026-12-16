import { afterEach, expect, it, vi } from "vitest";

const getDb = vi.fn();
vi.mock("../db/index.ts", () => ({ getDb }));

const { payHold } = await import("./pay-hold.ts");

afterEach(() => vi.restoreAllMocks());

it("refuses an id that isn't a Hold id without reading the database", async () => {
  expect(await payHold("not-an-id")).toEqual({ status: "failed" });
  expect(getDb).not.toHaveBeenCalled();
});

it("reports a failure and logs only its code", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  getDb.mockImplementation(() => {
    throw new Error("meera@example.com", { cause: { code: "08006" } });
  });
  expect(await payHold("00000000-0000-4000-8000-000000000000")).toEqual({
    status: "failed",
  });
  expect(log).toHaveBeenCalledOnce();
  expect(String(log.mock.calls[0])).toContain("08006");
  expect(String(log.mock.calls[0])).not.toContain("meera");
});
