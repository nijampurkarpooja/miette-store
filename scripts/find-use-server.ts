const USE_SERVER_DIRECTIVE = /^\s*(["'])use server\1;?\s*$/gm;
const ACTIONS_FOLDER = /^src\/server\/actions\//;

export function misplacedUseServer(source: string, fileName: string): number[] {
  if (ACTIONS_FOLDER.test(fileName)) return [];
  return [...source.matchAll(USE_SERVER_DIRECTIVE)].map(
    (match) => source.slice(0, match.index).split("\n").length,
  );
}
