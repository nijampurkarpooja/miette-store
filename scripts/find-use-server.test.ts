import { describe, expect, it } from "vitest";
import { misplacedUseServer } from "./find-use-server";

describe("misplacedUseServer", () => {
  it("flags file-level and inline directives outside the actions folder", () => {
    const source = [
      '"use server";',
      "export async function a() {}",
      "export function Page() {",
      "  async function save() {",
      "    'use server'",
      "  }",
      "}",
    ].join("\n");
    expect(misplacedUseServer(source, "src/app/page.tsx")).toEqual([1, 5]);
  });

  it("allows directives inside src/server/actions", () => {
    expect(
      misplacedUseServer('"use server";\n', "src/server/actions/book.ts"),
    ).toEqual([]);
  });

  it("ignores the phrase inside other strings and client directives", () => {
    const source = '"use client";\nconst note = "we use server actions";\n';
    expect(misplacedUseServer(source, "src/components/a.tsx")).toEqual([]);
  });
});
