import { readFileSync } from "node:fs";
import { findComments } from "./find-comments.ts";
import { repoFiles } from "./repo-files.ts";

const failures = repoFiles(/\.(ts|tsx|mts|css)$/).flatMap((file) =>
  findComments(readFileSync(file, "utf8"), file).map(
    (hit) => `${file}:${hit.line}  ${hit.text.split("\n")[0]}`,
  ),
);

if (failures.length > 0) {
  console.error(
    `Comments are not allowed (rule N2 in ~/.claude/CODE_STANDARDS.md). Rename or restructure the code so it explains itself. Allowed: "shortcut: <limit>, <when to upgrade>", tool directives (@ts-expect-error, biome-ignore), and a one-line link.\n\n${failures.join("\n")}`,
  );
  process.exit(1);
}
