export interface Match {
  start: number;
  end: number;
  /** The line it begins in, counted from 1. */
  line: number;
  groups: { name: string; text: string | null }[];
}
export interface Matches {
  count: number;
  /** There are even more than were counted. */
  more: boolean;
  /** The first of them. */
  first: Match[];
  replaced: string | null;
}
const COUNTED = 100_000;
export const LISTED = 1000;

/** Everything in a text that a pattern finds. Some patterns take forever, so this only runs where it can be stopped. */
export function findMatches(pattern: RegExp, text: string, replacement: string | null): Matches {
  const first: Match[] = [];
  let [count, line, seen] = [0, 1, 0];
  const names = new Map<number, string>();
  const all = pattern.global;
  // With this, the groups with a name can be told from their place.
  const groups = new RegExp(`${pattern.source}|`, pattern.flags.replace(/[gy]/g, "")).exec("")!;
  const named = [...pattern.source.matchAll(/\\.|\[(?:\\.|[^\]\\])*\]|\((?:\?<([^=!>][^>]*)>|(?!\?))/g)].filter(([found]) => found.startsWith("("));
  named.forEach((found, i) => { if (found[1]) names.set(i + 1, found[1]); });
  for (const found of all ? text.matchAll(pattern) : [pattern.exec(text)]) {
    if (!found) break;
    if (++count > COUNTED) break;
    if (first.length >= LISTED) continue;
    for (let at = text.indexOf("\n", seen); at >= 0 && at < found.index; at = text.indexOf("\n", at + 1)) { line++; seen = at + 1; }
    first.push({
      start: found.index, end: found.index + found[0].length, line,
      groups: Array.from({ length: groups.length - 1 }, (_, i) => ({ name: names.get(i + 1) ?? String(i + 1), text: found[i + 1] ?? null })),
    });
  }
  pattern.lastIndex = 0;
  return { count: Math.min(count, COUNTED), more: count > COUNTED, first, replaced: replacement === null ? null : text.replace(pattern, replacement) };
}
