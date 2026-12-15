import { describe, expect, it } from "vitest";
import { isAuthorizedCron } from "./authorize.ts";

describe("isAuthorizedCron", () => {
  it("accepts the right bearer secret", () => {
    expect(isAuthorizedCron("Bearer s3cret", "s3cret")).toBe(true);
  });

  it.each([
    ["no header", null, "s3cret"],
    ["wrong secret", "Bearer other", "s3cret"],
    ["wrong scheme", "Basic s3cret", "s3cret"],
    ["bare secret", "s3cret", "s3cret"],
    ["unset secret", "Bearer undefined", undefined],
    ["empty secret", "Bearer ", ""],
  ])("rejects %s", (_name, header, secret) => {
    expect(isAuthorizedCron(header, secret)).toBe(false);
  });
});
