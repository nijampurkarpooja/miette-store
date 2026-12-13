import { readFileSync } from "node:fs";
import { misplacedUseServer } from "./find-use-server.ts";
import { repoFiles } from "./repo-files.ts";

const failures = repoFiles(/\.(ts|tsx|mts)$/).flatMap((file) =>
  misplacedUseServer(readFileSync(file, "utf8"), file).map(
    (line) => `${file}:${line}`,
  ),
);

if (failures.length > 0) {
  console.error(
    `"use server" is only allowed in src/server/actions/. Each one is a public endpoint, so it belongs where security review covers it. Move the action there and import it.\n\n${failures.join("\n")}`,
  );
  process.exit(1);
}
