import { matches } from "../../lib/diff";
import { RangeWriter, type Ranges } from "./ranges";

export interface Comparison {
  /** The lines beside each other, row by row, counted from 0. -1 where one side has nothing. */
  left: Int32Array<ArrayBuffer>;
  right: Int32Array<ArrayBuffer>;
  /** 1 for a row that is the same on both sides. */
  same: Uint8Array<ArrayBuffer>;
  removed: number;
  added: number;
  /** What changed inside of lines that are still alike. */
  leftChanges: Ranges;
  rightChanges: Ranges;
}

/** Above this share of common words, a line counts as the same one with changes. */
const ALIKE = 0.4;
/** So many pairs of lines are tried for the best fit. In a longer part, lines are taken in their order. */
const MOST_PAIRS = 2500;
/** With more words than this in two lines, only the part from the first to the last change is marked. */
const MOST_WORDS = 600;
/** So long is looked for changed words, in milliseconds. After that they are marked in the short way too. */
const TIME = 3000;

const wordsOf = (line: string): string[] => line.match(/[\p{L}\p{M}\p{N}_]+|\s+|[^\s]/gu) ?? [];
const isSpace = (word: string | undefined): boolean => word !== undefined && !word.trim();

/** How much of two lines is the same, from 0 to 1. The order of the words does not matter for this. */
function likeness(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): number {
  let [all, common] = [0, 0];
  for (const [word, n] of a) {
    all += n;
    common += Math.min(n, b.get(word) ?? 0);
  }
  for (const n of b.values()) all += n;
  return all ? (2 * common) / all : 1;
}

function countWords(line: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const word of wordsOf(line.slice(0, 2000))) if (!isSpace(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
}

/** Finds the lines of a changed part that belong together, in rising order. */
function pairs(a: readonly string[], b: readonly string[]): [number, number][] {
  const [n, m] = [a.length, b.length];
  if (!n || !m) return [];
  const [left, right] = [a.map(countWords), b.map(countWords)];
  const alike = (i: number, j: number) => { const share = likeness(left[i]!, right[j]!); return share >= ALIKE ? share : 0; };
  if (n * m > MOST_PAIRS) return Array.from({ length: Math.min(n, m) }, (_, i): [number, number] => [i, i]).filter(([i, j]) => alike(i, j));
  const shares = a.map((_, i) => b.map((__, j) => alike(i, j)));
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const share = shares[i]![j]!;
      best[i]![j] = Math.max(best[i + 1]![j]!, best[i]![j + 1]!, share ? share + best[i + 1]![j + 1]! : 0);
    }
  }
  const found: [number, number][] = [];
  for (let i = 0, j = 0; i < n && j < m;) {
    const share = shares[i]![j]!;
    if (share && best[i]![j] === share + best[i + 1]![j + 1]!) found.push([i++, j++]);
    else if (best[i]![j] === best[i + 1]![j]) i++;
    else j++;
  }
  return found;
}

/** Marks what is not in `kept`. Two changes with only a space between them become one. */
function mark(words: readonly string[], kept: ReadonlySet<number>, ignoreSpaces: boolean, writer: RangeWriter): void {
  let [place, start, end] = [0, -1, -1];
  words.forEach((word, i) => {
    const changed = !kept.has(i) && !(ignoreSpaces && isSpace(word));
    if (changed) {
      if (start < 0) start = place;
      end = place + word.length;
    } else if (start >= 0 && !isSpace(word)) {
      writer.add(start, end);
      start = -1;
    }
    place += word.length;
  });
  if (start >= 0) writer.add(start, end);
}

/** Marks everything from the first to the last difference. */
function markRoughly(a: string, b: string, left: RangeWriter, right: RangeWriter): void {
  const most = Math.min(a.length, b.length);
  let [start, tail] = [0, 0];
  while (start < most && a[start] === b[start]) start++;
  while (tail < most - start && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  left.add(start, a.length - tail);
  right.add(start, b.length - tail);
}

export const linesOf = (text: string): string[] => text.split("\n");

/** Finds out which lines were removed, added and changed from one text to another. */
export function compareTexts(before: string, after: string, ignoreSpaces: boolean): Comparison {
  const [a, b] = [linesOf(before), linesOf(after)];
  const keys = (lines: string[]) => (ignoreSpaces ? lines.map((line) => line.replace(/\s+/g, "")) : lines);
  // In code, a line that is there only once is a good place to hold on to.
  const kept = matches(keys(a), keys(b), 1);
  const [left, right, same]: [number[], number[], number[]] = [[], [], []];
  const [leftChanges, rightChanges] = [new RangeWriter(), new RangeWriter()];
  const row = (i: number, j: number, equal: 0 | 1) => { left.push(i); right.push(j); same.push(equal); };
  const limit = performance.now() + TIME;

  const markWords = (i: number, j: number) => {
    leftChanges.goTo(i);
    rightChanges.goTo(j);
    const [x, y] = [wordsOf(a[i]!), wordsOf(b[j]!)];
    if (x.length + y.length > MOST_WORDS || performance.now() > limit) return markRoughly(a[i]!, b[j]!, leftChanges, rightChanges);
    const common = matches(x, y);
    mark(x, new Set(common.map(([at]) => at)), ignoreSpaces, leftChanges);
    mark(y, new Set(common.map(([, at]) => at)), ignoreSpaces, rightChanges);
  };

  let [fromA, fromB] = [0, 0];
  for (const [toA, toB] of [...kept, [a.length, b.length] as const]) {
    let [i, j] = [fromA, fromB];
    /** Lines that have no partner stand beside each other too, which saves room. */
    const alone = (endA: number, endB: number) => { while (i < endA || j < endB) row(i < endA ? i++ : -1, j < endB ? j++ : -1, 0); };
    for (const [atA, atB] of pairs(a.slice(fromA, toA), b.slice(fromB, toB))) {
      alone(fromA + atA, fromB + atB);
      markWords(i, j);
      row(i++, j++, 0);
    }
    alone(toA, toB);
    if (toA < a.length) row(toA, toB, 1);
    [fromA, fromB] = [toA + 1, toB + 1];
  }
  return {
    left: Int32Array.from(left), right: Int32Array.from(right), same: Uint8Array.from(same),
    removed: a.length - kept.length, added: b.length - kept.length,
    leftChanges: leftChanges.finish(a.length), rightChanges: rightChanges.finish(b.length),
  };
}
