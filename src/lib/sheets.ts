import type { Size } from "./geometry";
import { countTo } from "./lists";

/** Several pages on one sheet of paper. */

export type SheetOrder = "normal" | "booklet" | "repeat";
export const PER_SHEET = [2, 4, 6, 8, 9, 16] as const;

export interface SheetLayout {
  /** Cells of a sheet. */
  count: number;
  order: SheetOrder;
  /** Both in points. */
  margin: number;
  gap: number;
  lines: boolean;
}

/** The pages of each sheet, from 0, or `null` for an empty place. */
export function sheetPlan(pages: number, count: number, order: SheetOrder): (number | null)[][] {
  if (order === "repeat") return countTo(pages).map((page) => countTo(count).map(() => page));
  if (order === "booklet") {
    // Printed on both sides and folded in the middle, the pages come out in order.
    const total = Math.ceil(pages / 4) * 4;
    const at = (page: number) => (page < pages ? page : null);
    return countTo(total / 2).map((side) => (side % 2 ? [at(side), at(total - 1 - side)] : [at(total - 1 - side), at(side)]));
  }
  return countTo(Math.ceil(pages / count)).map((sheet) => countTo(count).map((i) => (sheet * count + i < pages ? sheet * count + i : null)));
}

export interface SheetGrid {
  sheet: Size;
  columns: number;
  rows: number;
  /** The size of each place. */
  cell: Size;
}

/** Lays the paper and the rows so that pages of a size come out as large as they can. */
export function sheetGrid(paper: Size, page: Size, { count, margin, gap }: Pick<SheetLayout, "count" | "margin" | "gap">): SheetGrid {
  let best: (SheetGrid & { scale: number }) | null = null;
  for (const sheet of [paper, { width: paper.height, height: paper.width }]) {
    for (let columns = 1; columns <= count; columns++) {
      if (count % columns) continue;
      const rows = count / columns;
      const cell = { width: (sheet.width - 2 * margin - (columns - 1) * gap) / columns, height: (sheet.height - 2 * margin - (rows - 1) * gap) / rows };
      const scale = Math.min(cell.width / page.width, cell.height / page.height);
      if (!best || scale > best.scale + 1e-6) best = { sheet, columns, rows, cell, scale };
    }
  }
  const { scale: _, ...grid } = best!;
  return grid;
}
