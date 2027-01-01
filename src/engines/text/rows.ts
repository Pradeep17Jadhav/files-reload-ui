import type { Comparison } from "./compare";

/** One line of what is shown: a row of two lines, or only one of them, or a button in the place of many that are the same. */
export type Row =
  | { left: number; right: number; same: boolean }
  | { fold: number; count: number };

/** So many lines around a change stay in view. */
const AROUND = 3;
/** Fewer than this are not worth a button. */
const FEWEST = 4;

interface Options {
  /** Removed lines stand above added ones, instead of beside them. */
  oneColumn: boolean;
  /** Long parts without a change are folded. */
  onlyChanges: boolean;
  /** Folds that were opened, by their number. */
  opened: ReadonlySet<number>;
}

/** The rows to show, and where each change begins among them. */
export function rowsOf({ left, right, same }: Pick<Comparison, "left" | "right" | "same">, { oneColumn, onlyChanges, opened }: Options): { rows: Row[]; changes: number[] } {
  const rows: Row[] = [];
  const changes: number[] = [];
  const all = same.length;
  const copy = (from: number, to: number, equal: boolean) => { for (let i = from; i < to; i++) rows.push({ left: left[i]!, right: right[i]!, same: equal }); };
  for (let start = 0, end = 0; start < all; start = end) {
    while (end < all && same[end] === same[start]) end++;
    if (same[start]) {
      const [first, last] = [start ? start + AROUND : 0, end < all ? end - AROUND : all];
      if (onlyChanges && last - first >= FEWEST && !opened.has(first)) {
        copy(start, first, true);
        rows.push({ fold: first, count: last - first });
        copy(last, end, true);
      } else copy(start, end, true);
      continue;
    }
    changes.push(rows.length);
    if (!oneColumn) {
      copy(start, end, false);
      continue;
    }
    for (let i = start; i < end; i++) if (left[i]! >= 0) rows.push({ left: left[i]!, right: -1, same: false });
    for (let i = start; i < end; i++) if (right[i]! >= 0) rows.push({ left: -1, right: right[i]!, same: false });
  }
  return { rows, changes };
}
