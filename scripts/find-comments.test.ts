import { describe, expect, it } from "vitest";
import { findComments } from "./find-comments";

describe("findComments", () => {
  it("flags line and block comments in TypeScript", () => {
    const source = 'const a = 1; // explain\n/* block */\nconst b = "x";\n';
    expect(findComments(source, "file.ts")).toEqual([
      { line: 1, text: "// explain" },
      { line: 2, text: "/* block */" },
    ]);
  });

  it("ignores comment markers inside strings and URLs", () => {
    const source = 'const url = "https://example.com"; const s = "/* no */";\n';
    expect(findComments(source, "file.ts")).toEqual([]);
  });

  it("flags JSX comments in TSX files", () => {
    const source = "export const A = () => <div>{/* hidden */}</div>;\n";
    expect(findComments(source, "file.tsx")).toEqual([
      { line: 1, text: "/* hidden */" },
    ]);
  });

  it("allows shortcuts, tool directives and one-line links", () => {
    const source = [
      "// shortcut: in-memory rate limit, move to Postgres at launch",
      "// @ts-expect-error upstream types miss the option",
      "// biome-ignore lint/style/useConst: reassigned in a loop",
      "// See https://razorpay.com/docs/webhooks/",
      "",
    ].join("\n");
    expect(findComments(source, "file.ts")).toEqual([]);
  });

  it("flags a trailing block comment and a last-line comment with no newline", () => {
    const source = "const a = 1; /* after */\nconst b = 2; // end";
    expect(findComments(source, "file.ts")).toEqual([
      { line: 1, text: "/* after */" },
      { line: 2, text: "// end" },
    ]);
  });

  it("flags CSS block comments", () => {
    expect(findComments("a {}\n/* note */\n", "file.css")).toEqual([
      { line: 2, text: "/* note */" },
    ]);
  });
});
