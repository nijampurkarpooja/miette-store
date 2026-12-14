import { describe, expect, it } from "vitest";
import { currentState } from "./site.ts";

describe("currentState", () => {
  it("marks the chapter whose page is open", () => {
    expect(currentState("/shop", "/shop")).toBe("page");
  });

  it("marks the chapter that contains the open page", () => {
    expect(currentState("/experiences/riso-night", "/experiences")).toBe(
      "true",
    );
  });

  it("leaves other chapters unmarked, including ones sharing a prefix", () => {
    expect(currentState("/shop-news", "/shop")).toBeUndefined();
    expect(currentState("/", "/shop")).toBeUndefined();
  });
});
