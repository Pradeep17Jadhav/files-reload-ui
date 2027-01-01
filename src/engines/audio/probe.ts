import type { InputKind } from "../../lib/fileType";
import { ascii, le32 } from "./bytes";
import { AAC_RATES, canCopy, doubled, read, soundTrackOf } from "./mp4";
import { id3Length } from "./tags";

/** What a file says about its sound. Browsers only tell after they changed it to what they were asked for. */
export interface Probe {
  /** Samples for each second. */
  rate: number;
  /** For each sample, in a file without loss. */
  bits: number;
  /** How much of the file is sound, or `null` for a file without loss, and where it is not known. */
  bytes: number | null;
  /** The length of that sound in seconds, where the file tells. */
  seconds: number | null;
  /** The sound can be taken out as it is. */
  copies: boolean;
}

const MP3_RATES = [44100, 48000, 32000];

async function look(file: Blob, kind: InputKind): Promise<Partial<Probe>> {
  if (kind === "m4a" || kind === "mp4" || kind === "mov") {
    const track = await soundTrackOf(file);
    return track ? { rate: track.rate, bits: track.bits ?? 16, bytes: track.bits ? null : track.bytes, seconds: track.seconds, copies: canCopy(track) } : {};
  }
  const head = await read(file, 0, 65536);
  const start = id3Length(head);
  switch (kind) {
    case "wav":
      for (let at = 12; at + 24 <= head.length; at += 8 + le32(head, at + 4) + (le32(head, at + 4) % 2)) if (ascii(head, at, 4) === "fmt ") return { rate: le32(head, at + 12), bits: head[at + 22]! };
      return {};
    case "flac": {
      const at = start + 18;
      return { rate: (head[at]! << 12) | (head[at + 1]! << 4) | (head[at + 2]! >> 4), bits: (((head[at + 2]! & 1) << 4) | (head[at + 3]! >> 4)) + 1 };
    }
    case "ogg": {
      const at = head.findIndex((byte, i) => byte === 1 && ascii(head, i + 1, 6) === "vorbis");
      return { rate: at < 0 ? 48000 : le32(head, at + 12), bytes: file.size };
    }
    case "mp3": {
      const bytes = start ? await read(file, start, 65536) : head;
      const at = bytes.findIndex((byte, i) => byte === 0xff && (bytes[i + 1]! & 0xe6) === 0xe2 && (bytes[i + 2]! & 12) !== 12 && bytes[i + 2]! >> 4 !== 15);
      const version = (bytes[at + 1]! >> 3) & 3;
      return { bytes: file.size - start, ...(at < 0 ? {} : { rate: MP3_RATES[(bytes[at + 2]! >> 2) & 3]! / (version === 3 ? 1 : version === 2 ? 2 : 4) }) };
    }
    case "aac": {
      const rate = AAC_RATES[((await read(file, start, 4))[2]! >> 2) & 15];
      return { bytes: file.size - start, ...(rate ? { rate: doubled(rate) } : {}) };
    }
    default: return {};
  }
}

const asked = new WeakMap<Blob, Promise<Probe>>();
/** Looked up once for each file. One that cannot be read this way is taken as usual sound, since the browser may still open it. */
export function probe(file: Blob, kind: InputKind): Promise<Probe> {
  let answer = asked.get(file);
  if (!answer) {
    answer = look(file, kind).catch((): Partial<Probe> => ({})).then(({ rate = 0, bits = 16, bytes = null, seconds = null, copies = false }) => ({ rate: rate >= 8000 && rate <= 192000 ? rate : 48000, bits, bytes, seconds, copies }));
    asked.set(file, answer);
  }
  return answer;
}

/** How many kbit/s the sound in a file has on average. `beside` are bytes in it that are no sound, such as a cover. */
export function kbitsOf({ bytes, seconds }: Probe, length: number, beside = 0): number | null {
  const time = seconds || length;
  return bytes && bytes > beside && time > 0 ? ((bytes - beside) * 8) / time / 1000 : null;
}
