import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { craftIds } from "./crafts.ts";

describe("craft filter styles", () => {
  const css = readFileSync("src/app/globals.css", "utf8");

  it.each([...craftIds, "open"])("has rules for %s", (id) => {
    expect(css).toContain(`[data-craft="${id}"]`);
  });
});
