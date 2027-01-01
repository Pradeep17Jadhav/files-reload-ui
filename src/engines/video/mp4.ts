import { AppError } from "../../lib/errors";
import { ascii, be32, concat, type Bytes } from "../audio/bytes";
import { boxesIn, moovOf, read, type Box } from "../audio/mp4";
import { assemble, type Piece } from "./pieces";
import { keyBefore, type Cut, type VideoInfo } from "./types";

/**
 * Cuts MP4 and MOV files without writing pictures or sound again. Only the index is read, which says where everything is.
 * The result has a new index, and its pictures and sound are places in the file that was chosen.
 */

/** One row for each picture or packet of sound, in the order of decoding. */
interface Samples {
  count: number;
  at: Float64Array;
  size: Uint32Array;
  /** When it is decoded, in parts of a second of its track. One more than there are samples, for the end. */
  time: Float64Array;
  /** How much later it is shown. */
  late: Int32Array;
  key: Uint8Array;
  /** For sound as plain numbers, which has a sample for each of them: how large and how long one is. Then a row stands for many. */
  unit: { size: number; length: number } | null;
}
interface Track {
  id: number;
  kind: "picture" | "sound";
  scale: number;
  /** What is added to the times in the track, for the time in the film. In seconds. */
  shift: number;
  /** How long the film shows of it, where it says that. */
  shown: number;
  tkhd: Bytes;
  /** Without the samples. */
  mdhd: Bytes;
  hdlr: Bytes;
  rest: Bytes[];
  stsd: Bytes;
  samples: Samples;
}

const be64 = (bytes: Uint8Array, at: number) => be32(bytes, at) * 2 ** 32 + be32(bytes, at + 4);
const signed = (value: number) => value | 0;
const odd = () => new AppError("odd-video");
/** More than hours of video need. A damaged file can claim anything. */
const MOST_SAMPLES = 20_000_000;

class Rows {
  count = 0;
  private room = 4096;
  at = new Float64Array(this.room);
  size = new Uint32Array(this.room);
  length = new Uint32Array(this.room);
  late = new Int32Array(this.room);
  key = new Uint8Array(this.room);
  /** Where the time jumps, in a file that is made of fragments. */
  jumps = new Map<number, number>();
  unit: Samples["unit"] = null;

  add(at: number, size: number, length: number, late: number, key: boolean): void {
    if (this.count === this.room) {
      if (this.room > MOST_SAMPLES) throw odd();
      this.room *= 2;
      const grow = <A extends Float64Array | Uint32Array | Int32Array | Uint8Array>(old: A): A => { const next = new (old.constructor as new (size: number) => A)(this.room); next.set(old); return next; };
      [this.at, this.size, this.length, this.late, this.key] = [grow(this.at), grow(this.size), grow(this.length), grow(this.late), grow(this.key)];
    }
    const i = this.count++;
    this.at[i] = at; this.size[i] = size; this.length[i] = length; this.late[i] = late; this.key[i] = key ? 1 : 0;
  }
  done(): Samples {
    const time = new Float64Array(this.count + 1);
    for (let i = 0, now = 0; i <= this.count; i++) { now = this.jumps.get(i) ?? now; time[i] = now; now += this.length[i] ?? 0; }
    return { count: this.count, at: this.at, size: this.size, time, late: this.late, key: this.key, unit: this.unit };
  }
}

/** The samples as one list, which most files have. */
function listed(moov: Bytes, stbl: Box, rows: Rows, isSound: boolean): void {
  const boxes = boxesIn(moov, stbl.body, stbl.end);
  const table = (type: string, width: number) => {
    const box = boxes.find((each) => each.type === type);
    const count = box ? Math.min(be32(moov, box.body + 4), Math.floor((box.end - box.body - 8) / (width * 4))) : 0;
    return { count, get: (row: number, column = 0) => be32(moov, box!.body + 8 + (row * width + column) * 4) };
  };
  const stsz = boxes.find(({ type }) => type === "stsz");
  if (!stsz) throw odd();
  const same = be32(moov, stsz.body + 4);
  const count = same ? be32(moov, stsz.body + 8) : Math.min(be32(moov, stsz.body + 8), (stsz.end - stsz.body - 12) / 4);
  const [lengths, lates, keys, runs, wide, narrow] = [table("stts", 2), table("ctts", 2), table("stss", 1), table("stsc", 3), table("co64", 2), table("stco", 1)];
  const everyKey = !boxes.some(({ type }) => type === "stss");
  const chunks = wide.count || narrow.count;
  if (isSound && same && lengths.count === 1) {
    // Old files count bytes here instead of samples.
    if (same === 1) throw odd();
    const length = lengths.get(0, 1);
    rows.unit = { size: same, length };
    for (let c = 0, run = 0, left = count; c < chunks && left > 0; c++) {
      while (run + 1 < runs.count && runs.get(run + 1) <= c + 1) run++;
      let at = wide.count ? wide.get(c) * 2 ** 32 + wide.get(c, 1) : narrow.get(c);
      for (let more = Math.min(left, runs.count ? runs.get(run, 1) : 0); more > 0;) {
        const many = Math.min(more, 1024);
        rows.add(at, many * same, many * length, 0, true);
        at += many * same;
        more -= many;
        left -= many;
      }
    }
    return;
  }
  let [run, lengthRow, lengthUsed, lateRow, lateUsed, keyRow] = [0, 0, 0, 0, 0, 0];
  for (let c = 0; c < chunks && rows.count < count; c++) {
    while (run + 1 < runs.count && runs.get(run + 1) <= c + 1) run++;
    let at = wide.count ? wide.get(c) * 2 ** 32 + wide.get(c, 1) : narrow.get(c);
    for (let k = runs.count ? runs.get(run, 1) : 0; k > 0 && rows.count < count; k--) {
      const i = rows.count;
      while (lengthRow < lengths.count && lengthUsed >= lengths.get(lengthRow)) { lengthRow++; lengthUsed = 0; }
      while (lateRow < lates.count && lateUsed >= lates.get(lateRow)) { lateRow++; lateUsed = 0; }
      while (keyRow < keys.count && keys.get(keyRow) < i + 1) keyRow++;
      const size = same || be32(moov, stsz.body + 12 + i * 4);
      rows.add(at, size, lengthRow < lengths.count ? lengths.get(lengthRow, 1) : 0, lateRow < lates.count ? signed(lates.get(lateRow, 1)) : 0, everyKey || (keyRow < keys.count && keys.get(keyRow) === i + 1));
      at += size;
      lengthUsed++;
      lateUsed++;
    }
  }
}

/** The samples in fragments, as recorders and streams write them. */
async function fragments(file: Blob, rows: Map<number, Rows>, usual: Map<number, number[]>): Promise<void> {
  for (let at = 0; at + 16 <= file.size; ) {
    const start = await read(file, at, 16);
    const size = be32(start, 0) === 1 ? be64(start, 8) : be32(start, 0) || file.size - at;
    if (size < 8) return;
    if (ascii(start, 4, 4) === "moof") {
      if (size > 50_000_000) throw odd();
      fragment(await read(file, at, size), at, rows, usual);
    }
    at += size;
  }
}
function fragment(moof: Bytes, place: number, rows: Map<number, Rows>, usual: Map<number, number[]>): void {
  let end = place;
  for (const traf of boxesIn(moof, 8, moof.length).filter(({ type }) => type === "traf")) {
    const boxes = boxesIn(moof, traf.body, traf.end);
    const tfhd = boxes.find(({ type }) => type === "tfhd");
    if (!tfhd) continue;
    const id = be32(moof, tfhd.body + 4);
    const flags = be32(moof, tfhd.body) & 0xffffff;
    let p = tfhd.body + 8;
    let base = flags & 0x20000 ? place : end;
    if (flags & 1) { base = be64(moof, p); p += 8; }
    if (flags & 2) p += 4;
    let [length, size, kind] = usual.get(id) ?? [0, 0, 0];
    if (flags & 8) { length = be32(moof, p); p += 4; }
    if (flags & 16) { size = be32(moof, p); p += 4; }
    if (flags & 32) kind = be32(moof, p);
    const into = rows.get(id);
    const tfdt = boxes.find(({ type }) => type === "tfdt");
    if (into && tfdt) into.jumps.set(into.count, moof[tfdt.body] ? be64(moof, tfdt.body + 4) : be32(moof, tfdt.body + 4));
    let at = base;
    for (const trun of boxes.filter(({ type }) => type === "trun")) {
      const has = be32(moof, trun.body) & 0xffffff;
      const count = be32(moof, trun.body + 4);
      let q = trun.body + 8;
      if (has & 1) { at = base + signed(be32(moof, q)); q += 4; }
      let first = has & 4 ? be32(moof, q) : null;
      if (has & 4) q += 4;
      const next = () => { const value = be32(moof, q); q += 4; return value; };
      for (let i = 0; i < count && q <= trun.end; i++) {
        const thisLength = has & 0x100 ? next() : length!;
        const thisSize = has & 0x200 ? next() : size!;
        const thisKind = has & 0x400 ? next() : first ?? kind!;
        const late = has & 0x800 ? signed(next()) : 0;
        first = null;
        into?.add(at, thisSize, thisLength, late, !(thisKind & 0x10000));
        at += thisSize;
      }
    }
    end = at;
  }
}

async function tracksOf(file: Blob): Promise<Track[]> {
  const moov = await moovOf(file);
  const root = moov && boxesIn(moov, 0, moov.length)[0];
  if (!moov || !root) throw new AppError("damaged");
  const inside = (box: Box | undefined, type: string) => box && boxesIn(moov, box.body, box.end).find((each) => each.type === type);
  const whole = (box: Box) => moov.slice(box.at, box.end);
  const top = boxesIn(moov, root.body, root.end);
  const mvhd = top.find(({ type }) => type === "mvhd");
  const filmScale = mvhd ? be32(moov, mvhd.body + (moov[mvhd.body] ? 20 : 12)) : 0;
  const mvex = top.find(({ type }) => type === "mvex");
  const usual = new Map((mvex ? boxesIn(moov, mvex.body, mvex.end) : []).filter(({ type }) => type === "trex").map(({ body }) => [be32(moov, body + 4), [12, 16, 20].map((k) => be32(moov, body + k))]));
  const rows = new Map<number, Rows>();
  const found: (Omit<Track, "samples">)[] = [];
  for (const trak of top.filter(({ type }) => type === "trak")) {
    const [tkhd, mdia] = [inside(trak, "tkhd"), inside(trak, "mdia")];
    const [mdhd, hdlr, minf] = [inside(mdia, "mdhd"), inside(mdia, "hdlr"), inside(mdia, "minf")];
    const stbl = inside(minf, "stbl");
    const stsd = inside(stbl, "stsd");
    if (!tkhd || !mdhd || !hdlr || !minf || !stbl || !stsd) continue;
    const handler = ascii(moov, hdlr.body + 8, 4);
    const kind = handler === "vide" ? "picture" : handler === "soun" ? "sound" : null;
    // A cover is a picture that stands still, as a second track.
    if (!kind || (kind === "picture" && found.some((track) => track.kind === "picture"))) continue;
    if (/^enc/.test(ascii(moov, stsd.body + 12, 4))) throw new AppError("protected");
    const id = be32(moov, tkhd.body + (moov[tkhd.body] ? 20 : 12));
    const scale = be32(moov, mdhd.body + (moov[mdhd.body] ? 20 : 12));
    if (!scale || !filmScale) throw odd();
    const elst = inside(inside(trak, "edts"), "elst");
    let [shift, shown, parts] = [0, Infinity, 0];
    if (elst) {
      const wide = moov[elst.body] === 1;
      const row = wide ? 20 : 12;
      for (let i = 0, p = elst.body + 8; i < be32(moov, elst.body + 4) && p + row <= elst.end; i++, p += row) {
        const length = (wide ? be64(moov, p) : be32(moov, p)) / filmScale;
        const from = wide ? (signed(be32(moov, p + 8)) < 0 ? -1 : be64(moov, p + 8)) : signed(be32(moov, p + 4));
        if (from < 0) { shift += length; continue; }
        if (parts++) throw odd();
        shift -= from / scale;
        // Fragments come later, so here it is often 0.
        if (length) shown = length + (shift + from / scale);
      }
    }
    const mine = new Rows();
    listed(moov, stbl, mine, kind === "sound");
    rows.set(id, mine);
    found.push({ id, kind, scale, shift, shown, tkhd: whole(tkhd), mdhd: whole(mdhd), hdlr: whole(hdlr), stsd: whole(stsd), rest: boxesIn(moov, minf.body, minf.end).filter(({ type }) => type !== "stbl").map(whole) });
  }
  if (mvex) await fragments(file, rows, usual);
  return found.map((track) => ({ ...track, samples: rows.get(track.id)!.done() })).filter(({ samples }) => samples.count > 0);
}

/** When a sample is shown in the film, in seconds. */
const shownAt = ({ samples, scale, shift }: Track, i: number) => (samples.time[i]! + samples.late[i]!) / scale + shift;
const endOf = (track: Track) => {
  let end = 0;
  const { count, time } = track.samples;
  // The last ones are not in the order in which they are shown.
  for (let i = Math.max(0, count - 32); i < count; i++) end = Math.max(end, shownAt(track, i) + (time[i + 1]! - time[i]!) / track.scale);
  return Math.min(end, track.shown);
};
const keysOf = (track: Track): number[] => {
  const keys: number[] = [];
  for (let i = 0; i < track.samples.count; i++) if (track.samples.key[i]) keys.push(Math.max(0, shownAt(track, i)));
  return keys;
};

export async function inspect(file: Blob): Promise<VideoInfo> {
  const tracks = await tracksOf(file);
  const picture = tracks.find(({ kind }) => kind === "picture");
  if (!picture) throw new AppError("no-video");
  return { seconds: endOf(picture), keys: Float64Array.from(keysOf(picture)), sounds: tracks.length - 1 };
}

const ints = (...values: number[]): Bytes => { const bytes = new Uint8Array(values.length * 4); const view = new DataView(bytes.buffer); values.forEach((value, i) => view.setUint32(i * 4, value)); return bytes; };
const box = (type: string, ...parts: Uint8Array[]): Bytes => {
  const body = concat(parts);
  return concat([ints(body.length + 8), new TextEncoder().encode(type), body]);
};
const full = (type: string, version: number, ...parts: Uint8Array[]) => box(type, ints(version * 2 ** 24), ...parts);
/** Equal values that follow each other become one row. */
function rowsOf(count: number, value: (i: number) => number): Bytes {
  const rows: number[] = [];
  for (let i = 0; i < count; i++) {
    const now = value(i);
    if (rows.length && rows[rows.length - 1] === now) rows[rows.length - 2]!++;
    else rows.push(1, now);
  }
  return concat([ints(rows.length / 2), fromList(rows)]);
}
const fromList = (values: ArrayLike<number>): Bytes => { const bytes = new Uint8Array(values.length * 4); const view = new DataView(bytes.buffer); for (let i = 0; i < values.length; i++) view.setUint32(i * 4, values[i]!); return bytes; };

/** Writes how long something is into a copy of its box. */
function withLength(bytes: Bytes, at: [narrow: number, wide: number], length: number): Bytes {
  const copy = bytes.slice();
  const view = new DataView(copy.buffer);
  if (copy[8]) { view.setUint32(at[1], Math.floor(length / 2 ** 32)); view.setUint32(at[1] + 4, length >>> 0); }
  else view.setUint32(at[0], length);
  return copy;
}

const FILM = 48_000;
/** A track with the samples that stay. */
interface Kept { track: Track; from: number; to: number; /** Of each chunk. */ offsets: number[]; counts: number[] }

function trakOf({ track, from, to, offsets, counts }: Kept, start: number, length: number, base: number): Bytes {
  const { samples, scale } = track;
  const n = to - from;
  const first = shownAt(track, from);
  // What lies before the cut is hidden, so that the picture and the sound stay together to the thousandth.
  const wait = Math.max(0, Math.round((first - start) * FILM));
  const skip = Math.max(0, Math.round((start - first) * scale)) + samples.late[from]!;
  const edits = [...(wait ? [[wait, 0xffffffff]] : []), [Math.max(0, Math.round(length * FILM) - wait), skip]];
  const elst = full("elst", 0, ints(edits.length), ...edits.map(([time, at]) => ints(time!, at!, 0x10000)));
  const late = samples.late.subarray(from, to);
  const keys: number[] = [];
  for (let i = 0; i < n; i++) if (samples.key[from + i]) keys.push(i + 1);
  const { unit } = samples;
  const runs: number[] = [];
  let row = from;
  let before = 0;
  counts.forEach((rows, i) => {
    let count = rows;
    if (unit) { count = 0; for (let k = 0; k < rows; k++) count += samples.size[row++]! / unit.size; }
    if (count !== before) runs.push(i + 1, count, 1);
    before = count;
  });
  const all = unit && (samples.time[to]! - samples.time[from]!) / unit.length;
  const stbl = box("stbl", plainName(track.stsd),
    full("stts", 0, unit ? ints(1, all!, unit.length) : rowsOf(n, (i) => Math.max(0, samples.time[from + i + 1]! - samples.time[from + i]!))),
    ...(late.some(Boolean) ? [full("ctts", late.some((value) => value < 0) ? 1 : 0, rowsOf(n, (i) => late[i]! >>> 0))] : []),
    ...(keys.length < n ? [full("stss", 0, ints(keys.length), fromList(keys))] : []),
    full("stsc", 0, ints(runs.length / 3), fromList(runs)),
    full("stsz", 0, ...(unit ? [ints(unit.size, all!)] : [ints(0, n), fromList(samples.size.subarray(from, to))])),
    full("stco", 0, ints(offsets.length), fromList(offsets.map((offset) => offset + base))));
  return box("trak", withLength(track.tkhd, [28, 36], Math.round(length * FILM)), box("edts", elst),
    box("mdia", withLength(track.mdhd, [24, 32], samples.time[to]! - samples.time[from]!), track.hdlr, box("minf", ...track.rest, stbl)));
}

/** Recorders can write H.264 under a name that few players know. Where its settings are in the index too, the usual name is right as well. */
function plainName(stsd: Bytes): Bytes {
  if (ascii(stsd, 20, 4) !== "avc3") return stsd;
  const avcC = boxesIn(stsd, 16 + 86, stsd.length).find(({ type }) => type === "avcC");
  if (!avcC || !(stsd[avcC.body + 5]! & 31)) return stsd;
  const copy = stsd.slice();
  copy[23] = 0x31;
  return copy;
}

export async function cut(file: Blob, { span, picture, sound }: Cut, report: (value: number) => void): Promise<Blob> {
  const all = await tracksOf(file);
  const film = all.find(({ kind }) => kind === "picture");
  const wanted = all.filter(({ kind }) => (kind === "picture" ? picture : sound));
  if (!wanted.length) throw new AppError(picture ? "no-video" : "no-sound");
  const lead = film ?? wanted[0]!;
  const start = span ? keyBefore(keysOf(lead), span.start) : 0;
  const end = Math.min(span?.end ?? Infinity, Math.max(...wanted.map(endOf)));
  const kept = wanted.flatMap((track): Kept[] => {
    const { count, key, time } = track.samples;
    let [from, to] = [0, 0];
    for (let i = 0; i < count; i++) {
      const at = shownAt(track, i);
      if (track.kind === "picture" ? key[i] && at <= start + 0.001 : at + (time[i + 1]! - time[i]!) / track.scale <= start) from = track.kind === "picture" ? i : i + 1;
      if (at < end - 0.0005) to = i + 1;
    }
    return to > from ? [{ track, from, to, offsets: [], counts: [] }] : [];
  });
  if (!kept.length) throw new AppError("empty");

  // In the order of the file, so that pictures and sound stay beside each other.
  const places: { at: number; size: number }[] = [];
  const now = kept.map(({ from }) => from);
  let [size, before] = [0, -1];
  for (;;) {
    let next = -1;
    kept.forEach(({ track, to }, k) => { if (now[k]! < to && (next < 0 || track.samples.at[now[k]!]! < kept[next]!.track.samples.at[now[next]!]!)) next = k; });
    if (next < 0) break;
    const { track: { samples }, offsets, counts } = kept[next]!;
    const i = now[next]!++;
    const at = samples.at[i]!;
    const last = places.at(-1);
    const follows = last && last.at + last.size === at;
    if (next === before && counts.at(-1)! < 500) counts[counts.length - 1]!++;
    else { offsets.push(size); counts.push(1); }
    if (follows) last.size += samples.size[i]!;
    else places.push({ at, size: samples.size[i]! });
    size += samples.size[i]!;
    before = next;
  }
  if (size > 4_000_000_000) throw new AppError("large-video");
  const start4 = await read(file, 0, 8);
  const ftyp = ascii(start4, 4, 4) === "ftyp" && be32(start4, 0) < 1000 && !(film && ascii(film.stsd, 20, 4) === "avc3") ? await read(file, 0, be32(start4, 0))
    : box("ftyp", new TextEncoder().encode("isom"), ints(512), new TextEncoder().encode("isomiso2avc1mp41"));
  const length = end - start;
  const moov = (base: number) => box("moov",
    full("mvhd", 0, ints(0, 0, FILM, Math.round(length * FILM), 0x10000, 0x1000000, 0, 0, 0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000, 0, 0, 0, 0, 0, 0, Math.max(...kept.map(({ track }) => track.id)) + 1)),
    ...kept.map((each) => trakOf(each, start, length, base)));
  const head = ftyp.length + moov(0).length + 8;
  const pieces: Piece[] = [ftyp, moov(head), ints(size + 8), new TextEncoder().encode("mdat"), ...places];
  return assemble(file, pieces, file.type || "video/mp4", report);
}
