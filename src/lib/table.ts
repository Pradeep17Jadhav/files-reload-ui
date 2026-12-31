import type { Area } from "./geometry";

/** Words of a page, with places in any unit that is the same across and down. */
export type PlacedWord = Area & { text: string };

interface Cell {
  text: string;
  from: number;
  to: number;
}

/** Finds the rows and columns that words stand in, by the empty room between them. There are no lines needed. */
export function tableOf(words: readonly PlacedWord[]): string[][] {
  const rows = rowsOf(words).map(cellsOf);
  const columns = columnsOf(rows);
  return rows.map((cells) => {
    const row = columns.map(() => "");
    for (const cell of cells) {
      const at = columnFor(cell, columns);
      row[at] = row[at] ? `${row[at]} ${cell.text}` : cell.text;
    }
    return row;
  });
}

function rowsOf(words: readonly PlacedWord[]): PlacedWord[][] {
  const rows: { words: PlacedWord[]; top: number; bottom: number }[] = [];
  for (const word of [...words].sort((a, b) => a.y + a.height / 2 - b.y - b.height / 2)) {
    const middle = word.y + word.height / 2;
    const row = rows.at(-1);
    if (row && middle < row.bottom && middle > row.top) {
      row.words.push(word);
      // Only tall words stretch a row, and not beyond twice the height it began with.
      if (word.height < (row.bottom - row.top) * 2) [row.top, row.bottom] = [Math.min(row.top, word.y), Math.max(row.bottom, word.y + word.height)];
    } else rows.push({ words: [word], top: word.y, bottom: word.y + word.height });
  }
  return rows.map((row) => row.words.sort((a, b) => a.x - b.x));
}

/** Words with only a space between them belong together. */
function cellsOf(row: PlacedWord[]): Cell[] {
  const height = Math.max(...row.map((word) => word.height));
  const cells: Cell[] = [];
  for (const { text, x, width } of row) {
    const last = cells.at(-1);
    if (last && x - last.to < height * 0.9) {
      last.text += ` ${text}`;
      last.to = Math.max(last.to, x + width);
    } else cells.push({ text, from: x, to: x + width });
  }
  return cells;
}

/** Cells that lie over each other are in one column. Rows with few cells, such as a heading over all of it, have no say. */
function columnsOf(rows: Cell[][]): { from: number; to: number }[] {
  const most = Math.max(0, ...rows.map((cells) => cells.length));
  const spans = rows.filter((cells) => cells.length >= most * 0.6).flat().sort((a, b) => a.from - b.from);
  const columns: { from: number; to: number }[] = [];
  for (const { from, to } of spans) {
    const last = columns.at(-1);
    if (last && from < last.to) last.to = Math.max(last.to, to);
    else columns.push({ from, to });
  }
  return columns;
}

function columnFor({ from, to }: Cell, columns: { from: number; to: number }[]): number {
  const closeness = columns.map((column) => Math.min(to, column.to) - Math.max(from, column.from));
  const over = closeness.findIndex((value) => value > 0);
  return over >= 0 ? over : closeness.indexOf(Math.max(...closeness));
}

/** `1,234.50` is a number. A long number of an account, or one that starts with 0, stays as it is written. */
export function numberIn(text: string): number | null {
  const plain = text.replace(/^\((.+)\)$/, "-$1").replace(/^[-−]/, "-");
  if (!/^-?(\d+|\d{1,3}(,\d{2,3})*,\d{3})(\.\d+)?$/.test(plain) || /^-?0\d/.test(plain)) return null;
  const digits = plain.replaceAll(",", "");
  return digits.replace(/\D/g, "").length > 15 ? null : Number(digits);
}

/** Whether a spreadsheet would run a text instead of showing it. A sign before a number, an amount or a phone number is fine. */
const runs = (text: string): boolean => /^[=@\t\r]/.test(text) || (/^[+-]/.test(text) && !/^[+-][\d\s.,()/\p{Sc}-]*[%\p{L}\p{Sc}]*$/u.test(text));

export const csvOf = (rows: readonly string[][]): string =>
  rows.map((row) => row.map((cell) => {
    const safe = runs(cell) ? `'${cell}` : cell;
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  }).join(",")).join("\r\n");
