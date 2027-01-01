/** Parts of many lines, in a form that moves between a worker and the page without being copied. */
export interface Ranges {
  /** Where the parts of each line begin in `parts`, and behind the last line where they end. */
  lines: Uint32Array<ArrayBuffer>;
  /** Three numbers for each part: its start and its end in the line, and its kind. */
  parts: Uint32Array<ArrayBuffer>;
}

/** Collects parts, line by line. */
export class RangeWriter {
  private readonly lines: number[] = [0];
  private readonly parts: number[] = [];
  add(start: number, end: number, kind = 1): void {
    if (end > start) this.parts.push(start, end, kind);
  }
  /** Ends the lines before this one, counted from 0. */
  goTo(line: number): void {
    while (this.lines.length <= line) this.lines.push(this.parts.length);
  }
  finish(count: number): Ranges {
    this.goTo(count);
    return { lines: Uint32Array.from(this.lines), parts: Uint32Array.from(this.parts) };
  }
}

/** A piece of a line that looks the same from its start to its end. */
export interface Piece {
  text: string;
  /** What it is in the code, as in `SYNTAX`, or 0. */
  color: number;
  changed: boolean;
  /** So many letters are left out here, and `text` is empty. */
  skipped?: number;
}

/** A line with more letters than this is shown shorter. */
const LONG = 5000;
/** What is left at both ends of a piece that is shown shorter. */
const ENDS = 300;

/** Cuts a line where its color changes, and where a changed part begins or ends. */
export function piecesOf(line: string, at: number, colors: Ranges | null, changes: Ranges | null): Piece[] {
  const kinds = (ranges: Ranges | null) => {
    let next = ranges?.lines[at] ?? 0;
    const end = ranges?.lines[at + 1] ?? 0;
    /** The kind at a place, and where that changes next. Places have to rise. */
    return (place: number): [kind: number, until: number] => {
      while (next < end && ranges!.parts[next + 1]! <= place) next += 3;
      if (next >= end) return [0, line.length];
      const [from, to, kind] = [ranges!.parts[next]!, ranges!.parts[next + 1]!, ranges!.parts[next + 2]!];
      return place < from ? [0, from] : [kind, to];
    };
  };
  const [colorAt, changeAt] = [kinds(colors), kinds(changes)];
  const pieces: Piece[] = [];
  for (let place = 0; place < line.length;) {
    const [[color, a], [change, b]] = [colorAt(place), changeAt(place)];
    const end = Math.min(a, b, line.length);
    const piece = { color, changed: change > 0 };
    if (line.length > LONG && end - place > ENDS * 3) {
      pieces.push({ ...piece, text: line.slice(place, place + ENDS) }, { ...piece, text: "", skipped: end - place - ENDS * 2 }, { ...piece, text: line.slice(end - ENDS, end) });
    } else pieces.push({ ...piece, text: line.slice(place, end) });
    place = end;
  }
  return pieces;
}
