import ts from "typescript";

const ALLOWED = [
  /^shortcut: /,
  /^@ts-expect-error \S/,
  /^biome-ignore/,
  /^https?:\/\/\S+$|^See https?:\/\/\S+$/,
];

export type CommentHit = { line: number; text: string };

function isAllowed(text: string): boolean {
  const body = text.replace(/^\/\/\s*|^\/\*+\s*|\s*\*+\/$/g, "").trim();
  return ALLOWED.some((pattern) => pattern.test(body));
}

function lineOf(source: string, offset: number): number {
  return source.slice(0, offset).split("\n").length;
}

function scriptComments(source: string, fileName: string): CommentHit[] {
  const kind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    kind,
  );
  const starts = new Set<number>();
  const visit = (node: ts.Node): void => {
    for (const range of ts.getLeadingCommentRanges(source, node.pos) ?? []) {
      starts.add(range.pos);
    }
    for (const range of ts.getTrailingCommentRanges(source, node.end) ?? []) {
      starts.add(range.pos);
    }
    for (const child of node.getChildren(file)) visit(child);
  };
  visit(file);
  return [...starts]
    .sort((a, b) => a - b)
    .map((pos) => ({
      line: lineOf(source, pos),
      text: source.slice(pos, commentEnd(source, pos)),
    }));
}

function commentEnd(source: string, start: number): number {
  if (source.startsWith("/*", start)) return source.indexOf("*/", start) + 2;
  const newline = source.indexOf("\n", start);
  return newline === -1 ? source.length : newline;
}

function cssComments(source: string): CommentHit[] {
  return [...source.matchAll(/\/\*[\s\S]*?\*\//g)].map((match) => ({
    line: lineOf(source, match.index),
    text: match[0],
  }));
}

export function findComments(source: string, fileName: string): CommentHit[] {
  const all = fileName.endsWith(".css")
    ? cssComments(source)
    : scriptComments(source, fileName);
  return all.filter((hit) => !isAllowed(hit.text));
}
