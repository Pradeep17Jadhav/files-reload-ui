import type { Bytes } from "../audio/bytes";

/** A new file is made of new bytes and of places in the file it comes from. */
export type Piece = Bytes | { at: number; size: number };

const WINDOW = 4_000_000;
/** Reads a file from its start to its end a few megabytes at a time, so that it never is in the memory as a whole. */
export class Reader {
  private window: Bytes = new Uint8Array();
  private from = 0;
  constructor(readonly file: Blob) {}

  async bytes(at: number, size: number): Promise<Bytes> {
    if (at < this.from || at + size > this.from + this.window.length) {
      this.window = new Uint8Array(await this.file.slice(at, at + Math.max(size, WINDOW)).arrayBuffer());
      this.from = at;
    }
    return this.window.subarray(at - this.from, at - this.from + size);
  }
}

/** Places this large stay in the file they are in, and are not read at all. */
const LARGE = 1_000_000;
const PART = 8_000_000;

/** Puts a file together. Small pieces are copied into parts of some megabytes, which the browser can put on the disk. */
export async function assemble(file: Blob, pieces: Iterable<Piece>, type: string, report: (value: number) => void): Promise<Blob> {
  const reader = new Reader(file);
  const parts: Blob[] = [];
  let [buffer, used] = [new Uint8Array(PART), 0];
  const flush = () => { if (used) parts.push(new Blob([buffer.subarray(0, used)])); used = 0; };
  const put = (bytes: Uint8Array) => {
    for (let from = 0; from < bytes.length; ) {
      const size = Math.min(PART - used, bytes.length - from);
      buffer.set(bytes.subarray(from, from + size), used);
      used += size;
      from += size;
      if (used === PART) flush();
    }
  };
  const take = async ({ at, size }: { at: number; size: number }) => {
    if (size >= LARGE) { flush(); parts.push(file.slice(at, at + size)); }
    else put(await reader.bytes(at, size));
    report(Math.min(1, (at + size) / file.size));
  };
  let last: { at: number; size: number } | null = null;
  for (const piece of pieces) {
    if (!(piece instanceof Uint8Array) && last && last.at + last.size === piece.at) { last.size += piece.size; continue; }
    if (last) await take(last);
    last = null;
    if (piece instanceof Uint8Array) put(piece);
    else last = { ...piece };
  }
  if (last) await take(last);
  flush();
  return new Blob(parts, { type });
}
