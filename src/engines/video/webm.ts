import { AppError } from "../../lib/errors";
import { concat, fromText, type Bytes } from "../audio/bytes";
import { assemble, Reader, type Piece } from "./pieces";
import { keyBefore, type Cut, type VideoInfo } from "./types";

/**
 * Cuts WebM and MKV files without writing pictures or sound again. These have no full index, so the file is read through once,
 * a few megabytes at a time. Recorders leave out how long a video is and where its parts are. The result has both.
 */

const ID = {
  head: 0x1a45dfa3, segment: 0x18538067, info: 0x1549a966, scale: 0x2ad7b1, length: 0x4489, muxer: 0x4d80, writer: 0x5741,
  tracks: 0x1654ae6b, track: 0xae, number: 0xd7, kind: 0x83, usual: 0x23e383, encodings: 0x6d80, encryption: 0x5035, encoding: 0x6240,
  cluster: 0x1f43b675, time: 0xe7, simple: 0xa3, group: 0xa0, block: 0xa1, needs: 0xfb, lasts: 0x9b, checksum: 0xbf,
  cues: 0x1c53bb6b, cue: 0xbb, cueTime: 0xb3, cuePlaces: 0xb7, cueTrack: 0xf7, cuePlace: 0xf1,
} as const;
/** What can follow a part of unknown length. */
const TOP: readonly number[] = [ID.cluster, ID.cues, ID.info, ID.tracks, 0x114d9b74, 0x1254c367, 0x1941a469, 0x1043a770];

interface Element { id: number; body: number; /** Infinity when it is not known. */ end: number }
function elementAt(bytes: Uint8Array, at: number, place = at): Element | null {
  const first = bytes[at];
  if (!first) return null;
  const idSize = Math.clz32(first) - 23;
  if (idSize > 4) return null;
  let id = 0;
  for (let i = 0; i < idSize; i++) id = id * 256 + (bytes[at + i] ?? 0);
  const lead = bytes[at + idSize];
  if (!lead) return null;
  const size = Math.clz32(lead) - 23;
  let length = lead & (0xff >> size);
  let open = length === 0xff >> size;
  for (let i = 1; i < size; i++) { const next = bytes[at + idSize + i] ?? 0; if (next !== 255) open = false; length = length * 256 + next; }
  const body = place + idSize + size;
  return { id, body, end: open ? Infinity : body + length };
}
function childrenOf(bytes: Uint8Array): (Element & { bytes: Uint8Array; whole: Uint8Array })[] {
  const found = [];
  for (let at = 0; at < bytes.length; ) {
    const element = elementAt(bytes, at);
    if (!element || element.end > bytes.length) break;
    found.push({ ...element, bytes: bytes.subarray(element.body, element.end), whole: bytes.subarray(at, element.end) });
    at = element.end;
  }
  return found;
}
const uint = (bytes: Uint8Array | undefined) => [...(bytes ?? [])].reduce((sum, byte) => sum * 256 + byte, 0);
const float = (bytes: Uint8Array) => { const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length); return bytes.length === 8 ? view.getFloat64(0) : bytes.length === 4 ? view.getFloat32(0) : 0; };

interface Block { at: number; size: number; /** Where its time is, two bytes that count from that of its cluster. */ stamp: number; cluster: number; /** The time of its cluster. */ base: number; time: number; track: number; key: boolean }
interface Film {
  head: Bytes;
  /** Nanoseconds in one step of its times. */
  scale: number;
  length: number;
  tracks: { number: number; kind: number; usual: number; whole: Bytes }[];
  blocks: Block[];
}

/** A part that should be short, and is read whole. */
const SHORT = 20_000_000;
const MOST_BLOCKS = 5_000_000;

async function readFilm(file: Blob, report: (value: number) => void): Promise<Film> {
  const reader = new Reader(file);
  const element = async (at: number) => elementAt(await reader.bytes(at, Math.min(16, file.size - at)), 0, at);
  const head = await element(0);
  if (head?.id !== ID.head || head.end > 10_000) throw new AppError("damaged");
  const film: Film = { head: (await reader.bytes(0, head.end)).slice(), scale: 1_000_000, length: 0, tracks: [], blocks: [] };
  const segment = await element(head.end);
  if (segment?.id !== ID.segment) throw new AppError("damaged");
  const body = async ({ body: from, end }: Element) => { if (end - from > SHORT) throw new AppError("odd-video"); return (await reader.bytes(from, end - from)).slice(); };
  const last = Math.min(file.size, segment.end);
  let [cluster, time] = [-1, 0];
  for (let at = segment.body, count = 0; at < last; count++) {
    if (count % 500 === 0) report(at / file.size);
    const now = await element(at);
    // A recording that was cut off still has all that came before.
    if (!now || (now.end > file.size && now.end !== Infinity)) break;
    let next = now.end;
    if (now.id === ID.cluster) { cluster++; time = 0; next = now.body; }
    else if (now.id === ID.time) time = uint(await body(now));
    else if (now.id === ID.simple || now.id === ID.group) {
      let [inner, key] = [now, true];
      if (now.id === ID.group) {
        for (let k = now.body; k < now.end; ) {
          const child = await element(k);
          if (!child) break;
          if (child.id === ID.block) inner = child;
          if (child.id === ID.needs) key = false;
          k = child.end;
        }
      }
      const start = await reader.bytes(inner.body, Math.min(12, file.size - inner.body));
      const size = Math.clz32(start[0] || 1) - 23;
      const track = uint(start.subarray(0, size)) - 2 ** (7 * size);
      if (now.id === ID.simple) key = (start[size + 2]! & 128) > 0;
      if (film.blocks.length > MOST_BLOCKS) throw new AppError("odd-video");
      film.blocks.push({ at, size: now.end - at, stamp: inner.body + size - at, cluster, base: time, time: time + (((start[size]! << 24) | (start[size + 1]! << 16)) >> 16), track, key });
    } else if (now.id === ID.info) {
      for (const { id, bytes } of childrenOf(await body(now))) {
        if (id === ID.scale) film.scale = uint(bytes) || 1_000_000;
        if (id === ID.length) film.length = float(bytes);
      }
    } else if (now.id === ID.tracks) {
      for (const { id, bytes, whole } of childrenOf(await body(now))) {
        if (id !== ID.track) continue;
        const parts = childrenOf(bytes);
        const value = (wanted: number) => uint(parts.find((part) => part.id === wanted)?.bytes);
        if (parts.some((part) => part.id === ID.encodings && childrenOf(part.bytes).some((each) => childrenOf(each.bytes).some((one) => one.id === ID.encryption)))) throw new AppError("protected");
        film.tracks.push({ number: value(ID.number), kind: value(ID.kind), usual: value(ID.usual), whole: whole.slice() });
      }
    } else if (now.end === Infinity) {
      if (!TOP.includes(now.id)) throw new AppError("odd-video");
      next = now.body;
    }
    at = next;
  }
  if (!film.tracks.length) throw new AppError("damaged");
  return film;
}

const PICTURE = 1;
const SOUND = 2;
const pictureOf = (film: Film) => film.tracks.find(({ kind }) => kind === PICTURE);
/** In the steps of the file. */
function endOf(film: Film): number {
  const ends = new Map<number, [last: number, before: number]>();
  for (const { track, time } of film.blocks) {
    const [last, before] = ends.get(track) ?? [-1, -1];
    if (time > last) ends.set(track, [time, last]);
    else if (time > before && time < last) ends.set(track, [last, time]);
  }
  // The last picture stays as long as the one before it, up to a second.
  const end = Math.max(0, ...[...ends].map(([number, [last, before]]) => {
    const usual = film.tracks.find((track) => track.number === number)?.usual;
    return last + (usual ? usual / film.scale : before < 0 ? 0 : Math.min(last - before, 1e9 / film.scale));
  }));
  return film.length > 0 ? Math.min(film.length, end) || film.length : end;
}
const keysOf = (film: Film, track: number) => film.blocks.filter((block) => block.track === track && block.key).map(({ time }) => time);

export async function inspect(file: Blob, report: (value: number) => void = () => {}): Promise<VideoInfo> {
  const film = await readFilm(file, report);
  const picture = pictureOf(film);
  if (!picture || !film.blocks.length) throw new AppError("no-video");
  const step = film.scale / 1e9;
  const sounds = film.tracks.filter(({ kind, number }) => kind === SOUND && film.blocks.some(({ track }) => track === number));
  return { seconds: endOf(film) * step, keys: Float64Array.from(keysOf(film, picture.number), (time) => time * step), sounds: sounds.length };
}

const idBytes = (id: number): Bytes => { const all = [id >>> 24, (id >>> 16) & 255, (id >>> 8) & 255, id & 255]; return Uint8Array.from(all.slice(all.findIndex(Boolean))); };
/** Always eight bytes, so that the places after it do not move. */
const wide = (value: number): Bytes => { const bytes = new Uint8Array(8); const view = new DataView(bytes.buffer); view.setUint32(0, Math.floor(value / 2 ** 32)); view.setUint32(4, value >>> 0); return bytes; };
const sizeBytes = (size: number): Bytes => { const bytes = wide(size); bytes[0] = 1; return bytes; };
const element = (id: number, ...parts: Uint8Array[]): Bytes => { const body = concat(parts); return concat([idBytes(id), sizeBytes(body.length), body]); };
const real = (value: number): Bytes => { const bytes = new Uint8Array(8); new DataView(bytes.buffer).setFloat64(0, value); return bytes; };

export async function cut(file: Blob, { span, picture, sound }: Cut, report: (value: number) => void): Promise<Blob> {
  const film = await readFilm(file, (value) => report(value / 2));
  const lead = pictureOf(film);
  const tracks = film.tracks.filter((track) => (track.kind === PICTURE ? picture && track === lead : track.kind === SOUND && sound));
  if (!tracks.length) throw new AppError(picture ? "no-video" : "no-sound");
  const steps = 1e9 / film.scale;
  const start = span && lead ? keyBefore(keysOf(film, lead.number), span.start * steps) : 0;
  const end = span ? Math.min(span.end * steps, endOf(film)) : Infinity;
  const numbers = new Set(tracks.map(({ number }) => number));
  let begun = !picture;
  const blocks = film.blocks.filter(({ track, time, key }) => {
    if (!numbers.has(track) || time < start || time >= end) return false;
    if (track !== lead?.number) return true;
    begun ||= key;
    return begun;
  });
  if (!blocks.length) throw new AppError("empty");

  // The same clusters as before. Their blocks count from them, so most can stay exactly as they are.
  const clusters: { time: number; blocks: Block[]; size: number }[] = [];
  let before = -1;
  for (const block of blocks) {
    const time = Math.max(0, block.base - start);
    if (block.cluster !== before || block.time - start - clusters.at(-1)!.time > 32_000) clusters.push({ time: block.cluster === before ? block.time - start : time, blocks: [], size: 0 });
    const now = clusters.at(-1)!;
    now.blocks.push(block);
    now.size += block.size;
    before = block.cluster;
  }
  const headOf = ({ time, size }: (typeof clusters)[number]) => { const stamp = element(ID.time, wide(time)); return concat([idBytes(ID.cluster), sizeBytes(stamp.length + size), stamp]); };
  const length = (span ? end : endOf(film)) - start;
  const info = element(ID.info, element(ID.scale, wide(film.scale)), element(ID.length, real(length)), element(ID.muxer, fromText("FilesReload")), element(ID.writer, fromText("FilesReload")));
  const trackList = element(ID.tracks, ...tracks.map(({ whole }) => whole));
  const main = (picture && lead ? lead : tracks[0]!).number;
  const cuesAt = (from: number) => {
    let at = from;
    return element(ID.cues, ...clusters.flatMap((cluster) => {
      const key = cluster.blocks.find((block) => block.track === main && block.key);
      const place = at;
      at += headOf(cluster).length + cluster.size;
      return key ? [element(ID.cue, element(ID.cueTime, wide(key.time - start)), element(ID.cuePlaces, element(ID.cueTrack, wide(main)), element(ID.cuePlace, wide(place))))] : [];
    }));
  };
  const lead2 = info.length + trackList.length;
  const cues = cuesAt(lead2 + cuesAt(0).length);
  const size = lead2 + cues.length + clusters.reduce((sum, cluster) => sum + headOf(cluster).length + cluster.size, 0);
  const pieces: Piece[] = [film.head, idBytes(ID.segment), sizeBytes(size), info, trackList, cues];
  const reader = new Reader(file);
  for (const cluster of clusters) {
    pieces.push(headOf(cluster));
    for (const { at, size: length, stamp, time, base } of cluster.blocks) {
      const next = time - start - cluster.time;
      if (next === time - base) { pieces.push({ at, size: length }); continue; }
      const old = (await reader.bytes(at, stamp + 2)).slice();
      old[stamp] = (next >> 8) & 255; old[stamp + 1] = next & 255; pieces.push(old, { at: at + stamp + 2, size: length - stamp - 2 });
    }
  }
  return assemble(file, pieces, file.type || "video/webm", (value) => report(0.5 + value / 2));
}
