import { AppError } from "../../lib/errors";
import { sum } from "../../lib/numbers";
import { ascii, be32, concat, type Bytes } from "./bytes";
import type { Span } from "./types";

/** Reads the boxes of MP4, M4A and MOV files, and takes the sound out of them as it is. */

export interface Box {
  type: string;
  at: number;
  /** Where its content begins. */
  body: number;
  end: number;
}
export function boxesIn(bytes: Uint8Array, from: number, to: number): Box[] {
  const boxes: Box[] = [];
  for (let at = from; at + 8 <= to; ) {
    let size = be32(bytes, at);
    let body = at + 8;
    if (size === 1) { size = be32(bytes, at + 8) * 2 ** 32 + be32(bytes, at + 12); body = at + 16; }
    if (size === 0) size = to - at;
    if (size < 8) break;
    boxes.push({ type: ascii(bytes, at + 4, 4), at, body, end: Math.min(to, at + size) });
    at += size;
  }
  return boxes;
}

export const read = async (file: Blob, from: number, size: number): Promise<Bytes> => new Uint8Array(await file.slice(from, from + size).arrayBuffer());

/** The part that says what is where. The sound and the picture themselves are not read. */
export async function moovOf(file: Blob): Promise<Bytes | null> {
  for (let at = 0; at + 16 <= file.size; ) {
    const start = await read(file, at, 16);
    const size = be32(start, 0) === 1 ? be32(start, 8) * 2 ** 32 + be32(start, 12) : be32(start, 0) || file.size - at;
    if (ascii(start, 4, 4) === "moov") return read(file, at, size);
    if (size < 8) return null;
    at += size;
  }
  return null;
}

export interface SoundTrack {
  rate: number;
  /** For each sample, in a track without loss. `null` for the others. */
  bits: number | null;
  channels: number;
  /** All its packets together. */
  bytes: number;
  seconds: number;
  /** What a decoder has to know, for AAC only. Without it, or without packets, the sound cannot be copied. */
  config: Uint8Array | null;
  packets(): { at: number; size: number; time: number; length: number }[];
}

/** How many samples AAC can have for each second, by the number that stands for it in a file. */
export const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000];
/** AAC for low rates often has a part that doubles it. */
export const doubled = (rate: number) => (rate <= 24000 ? rate * 2 : rate);

/** `esds` is made of parts in parts, each with a kind and a length. */
function aacConfig(bytes: Uint8Array, from: number, to: number): Uint8Array | null {
  let at = from;
  let isAac = false;
  while (at < to) {
    const kind = bytes[at++]!;
    let size = 0;
    for (let more = true; more && at < to; at++) { size = (size << 7) | (bytes[at]! & 127); more = bytes[at]! > 127; }
    if (kind === 3) at += 3;
    else if (kind === 4) { isAac = bytes[at] === 0x40; at += 13; }
    else if (kind === 5) return isAac ? bytes.slice(at, at + size) : null;
    else at += size;
  }
  return null;
}

/** The first track with sound, or `null` when there is none. */
export async function soundTrackOf(file: Blob): Promise<SoundTrack | null> {
  const moov = await moovOf(file);
  if (!moov) return null;
  const inside = (box: Box | undefined, type: string) => box && boxesIn(moov, box.body, box.end).find((each) => each.type === type);
  const root = boxesIn(moov, 0, moov.length)[0];
  for (const trak of root ? boxesIn(moov, root.body, root.end).filter(({ type }) => type === "trak") : []) {
    const mdia = inside(trak, "mdia");
    const stbl = inside(inside(mdia, "minf"), "stbl");
    const stsd = inside(stbl, "stsd");
    const entry = stsd && boxesIn(moov, stsd.body + 8, stsd.end).find(({ type }) => ["mp4a", "alac", "fLaC", "Opus"].includes(type));
    const mdhd = inside(mdia, "mdhd");
    if (!entry || !mdhd) continue;
    const scale = be32(moov, mdhd.body + (moov[mdhd.body] ? 20 : 12));
    const table = (type: string, width: number): number[][] => {
      const box = inside(stbl, type);
      if (!box) return [];
      // A damaged file can name any number, so no more are read than fit.
      const count = Math.min(be32(moov, box.body + 4), Math.floor((box.end - box.body - 8) / (width * 4)));
      return Array.from({ length: count }, (_, i) => Array.from({ length: width }, (_, k) => be32(moov, box.body + 8 + (i * width + k) * 4)));
    };
    const stsz = inside(stbl, "stsz");
    if (!stsz) continue;
    const same = be32(moov, stsz.body + 4);
    const lengths = table("stts", 2);
    const sizes = Array.from({ length: Math.min(be32(moov, stsz.body + 8), same ? sum(lengths.map(([count]) => count!)) : (stsz.end - stsz.body - 12) / 4) }, (_, i) => same || be32(moov, stsz.body + 12 + i * 4));
    // QuickTime puts more numbers, and sometimes another box, before the one that is looked for here.
    const version = (moov[entry.body + 8]! << 8) | moov[entry.body + 9]!;
    const parts = boxesIn(moov, entry.body + 28 + (version === 1 ? 16 : version === 2 ? 36 : 0), entry.end);
    const esds = parts.find(({ type }) => type === "esds") ?? inside(parts.find(({ type }) => type === "wave"), "esds");
    return {
      rate: doubled(be32(moov, entry.body + 24) >>> 16),
      channels: moov[entry.body + 17]!,
      bits: entry.type === "alac" || entry.type === "fLaC" ? moov[entry.body + 19]! : null,
      bytes: sum(sizes),
      seconds: sum(lengths.map(([count, length]) => count! * length!)) / (scale || 1),
      config: entry.type === "mp4a" && esds ? aacConfig(moov, esds.body + 4, esds.end) : null,
      packets: () => {
        const wide = table("co64", 2).map(([high, low]) => high! * 2 ** 32 + low!);
        const chunks = wide.length ? wide : table("stco", 1).map(([at]) => at!);
        const runs = table("stsc", 3);
        const found: { at: number; size: number; time: number; length: number }[] = [];
        let [run, step, used, time] = [0, 0, 0, 0];
        chunks.forEach((start, c) => {
          while (run + 1 < runs.length && runs[run + 1]![0]! <= c + 1) run++;
          let at = start;
          for (let i = 0; i < (runs[run]?.[1] ?? 0) && found.length < sizes.length; i++) {
            const size = sizes[found.length]!;
            const length = (lengths[step]?.[1] ?? 1024) / scale;
            found.push({ at, size, time, length });
            at += size;
            time += length;
            if (++used >= (lengths[step]?.[0] ?? Infinity)) { step++; used = 0; }
          }
        });
        return found;
      },
    };
  }
  return null;
}

/** Whether the sound can go into an M4A file as it is. A video that is cut into fragments says what it has, but not where. */
export const canCopy = (track: SoundTrack | null): boolean => !!track?.config && track.bytes > 0;

/** The sound of a video as an M4A file, without writing it again, so nothing is lost. A part begins and ends at the nearest packet. */
export async function copySound(file: Blob, span: Span | null, report: (value: number) => void = () => {}): Promise<Blob> {
  const track = await soundTrackOf(file);
  if (!track?.config) throw new AppError("cant-write");
  const wanted = track.packets().filter(({ time, length }) => !span || (time + length / 2 >= span.start && time + length / 2 < span.end));
  if (!wanted.length) throw new AppError("empty");
  const { Muxer, ArrayBufferTarget } = await import("mp4-muxer");
  // As the sound itself has it. Some programs write something else beside it.
  const rate = AAC_RATES[((track.config[0]! & 7) << 1) | (track.config[1]! >> 7)] ?? track.rate;
  const channels = (track.config[1]! >> 3) & 15 || track.channels;
  const muxer = new Muxer({ target: new ArrayBufferTarget(), audio: { codec: "aac", numberOfChannels: channels, sampleRate: rate }, fastStart: "in-memory", firstTimestampBehavior: "offset" });
  const meta = { decoderConfig: { codec: "mp4a.40.2", sampleRate: rate, numberOfChannels: channels, description: concat([track.config]) } };
  for (let i = 0; i < wanted.length; ) {
    // Packets that lie close together are read at once.
    const first = wanted[i]!;
    let last = i;
    while (last + 1 < wanted.length && wanted[last + 1]!.at >= wanted[last]!.at && wanted[last + 1]!.at + wanted[last + 1]!.size - first.at < 4_000_000) last++;
    const bytes = await read(file, first.at, wanted[last]!.at + wanted[last]!.size - first.at);
    for (; i <= last; i++) {
      const { at, size, time, length } = wanted[i]!;
      muxer.addAudioChunkRaw(bytes.slice(at - first.at, at - first.at + size), "key", Math.round(time * 1e6), Math.round(length * 1e6), i ? undefined : meta);
    }
    report(i / wanted.length);
  }
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: "audio/mp4" });
}
