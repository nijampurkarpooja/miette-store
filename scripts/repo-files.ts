import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

export function repoFiles(extensions: RegExp): string[] {
  return execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { encoding: "utf8" },
  )
    .split("\0")
    .filter(
      (file) =>
        extensions.test(file) && !file.endsWith(".d.ts") && existsSync(file),
    );
}
