import { lengthOf, type Pcm } from "./types";

/** Whole numbers out of sound, as WAV and FLAC store them. */
export function toIntegers(channel: Float32Array, bits: number): Int32Array {
  const most = 2 ** (bits - 1);
  const out = new Int32Array(channel.length);
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-most, Math.min(most - 1, Math.round(channel[i]! * most)));
  return out;
}

/** The samples of all channels in turns. Every device that runs a browser stores numbers the way WAV wants them, with the small end first. */
function samplesOf({ channels }: Pcm, bits: 16 | 24 | 32): Uint8Array<ArrayBuffer> {
  const count = channels.length;
  const size = (channels[0]!.length * count * bits) / 8;
  const bytes = new Uint8Array(size + (size % 2));
  const whole = bits === 32 ? new Float32Array(bytes.buffer) : bits === 16 ? new Int16Array(bytes.buffer) : null;
  channels.forEach((channel, c) => {
    const values = bits === 32 ? channel : toIntegers(channel, bits);
    if (whole) for (let i = 0, at = c; i < values.length; i++, at += count) whole[at] = values[i]!;
    else for (let i = 0, at = c * 3; i < values.length; i++, at += count * 3) {
      const value = values[i]!;
      bytes[at] = value;
      bytes[at + 1] = value >> 8;
      bytes[at + 2] = value >> 16;
    }
  });
  return bytes;
}

/** A WAV file. 32 bits are written as they are, for the next tool to go on without any loss. */
export function writeWav(pcm: Pcm, bits: 16 | 24 | 32): Blob {
  const count = pcm.channels.length;
  const size = (bits / 8) * count;
  const bytes = lengthOf(pcm) * size;
  const header = new DataView(new ArrayBuffer(44));
  const word = (at: number, text: string) => [...text].forEach((letter, i) => header.setUint8(at + i, letter.charCodeAt(0)));
  word(0, "RIFF");
  header.setUint32(4, 36 + bytes + (bytes % 2), true);
  word(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, bits === 32 ? 3 : 1, true);
  header.setUint16(22, count, true);
  header.setUint32(24, pcm.rate, true);
  header.setUint32(28, pcm.rate * size, true);
  header.setUint16(32, size, true);
  header.setUint16(34, bits, true);
  word(36, "data");
  header.setUint32(40, bytes, true);
  return new Blob([header.buffer, samplesOf(pcm, bits)], { type: "audio/wav" });
}
