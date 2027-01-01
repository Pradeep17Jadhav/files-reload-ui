import { toIntegers } from "./wav";
import { lengthOf, type Pcm } from "./types";

/** Writes FLAC, which is smaller than WAV and loses nothing (RFC 9639). */

const BLOCK = 4096;

class Bits {
  private bytes = new Uint8Array(1 << 16);
  private length = 0;
  private held = 0;
  private count = 0;

  /** Up to 32 bits. */
  write(value: number, bits: number): void {
    if (bits > 16) {
      this.write((value >>> 16) & 0xffff, bits - 16);
      value &= 0xffff;
      bits = 16;
    }
    this.held = (this.held << bits) | (value & ((1 << bits) - 1));
    this.count += bits;
    while (this.count >= 8) {
      this.count -= 8;
      this.byte((this.held >>> this.count) & 255);
    }
    this.held &= (1 << this.count) - 1;
  }
  /** That many zeros and a one. */
  unary(zeros: number): void {
    for (; zeros >= 15; zeros -= 15) this.write(0, 15);
    this.write(1, zeros + 1);
  }
  byte(value: number): void {
    if (this.length === this.bytes.length) {
      const larger = new Uint8Array(this.length * 2);
      larger.set(this.bytes);
      this.bytes = larger;
    }
    this.bytes[this.length++] = value;
  }
  align(): void {
    if (this.count) this.write(0, 8 - this.count);
  }
  get size(): number { return this.length; }
  view(from = 0): Uint8Array { return this.bytes.subarray(from, this.length); }
}

const table = (bits: number, polynomial: number) => Uint16Array.from({ length: 256 }, (_, i) => {
  let value = i << (bits - 8);
  for (let n = 0; n < 8; n++) value = (value & (1 << (bits - 1)) ? (value << 1) ^ polynomial : value << 1) & ((1 << bits) - 1);
  return value;
});
const [CRC8, CRC16] = [table(8, 0x07), table(16, 0x8005)];
const crc8 = (bytes: Uint8Array) => bytes.reduce((crc, byte) => CRC8[crc ^ byte]!, 0);
const crc16 = (bytes: Uint8Array) => { let crc = 0; for (const byte of bytes) crc = ((crc << 8) ^ CRC16[(crc >> 8) ^ byte]!) & 0xffff; return crc; };

interface Plan {
  samples: Int32Array;
  bits: number;
  /** `-1` for a block in which every sample is the same. */
  order: number;
  residual: Int32Array;
  /** How many parts the rest is cut into, as a power of two, and the Rice parameter of each. */
  partition: number;
  parameters: number[];
  size: number;
}

/** The rest after guessing each sample from those before. The guess that leaves the least is taken. */
function guess(samples: Int32Array): { order: number; residual: Int32Array } {
  const length = samples.length;
  const sums = [0, 0, 0, 0, 0];
  // Each guess is the difference between two of the one before, so all of them come out of one pass.
  let a1 = 0, b1 = 0, c1 = 0, d1 = 0;
  for (let i = 0; i < length; i++) {
    const a = samples[i]!;
    const b = a - a1;
    const c = b - b1;
    const d = c - c1;
    sums[0]! += Math.abs(a);
    if (i > 0) sums[1]! += Math.abs(b);
    if (i > 1) sums[2]! += Math.abs(c);
    if (i > 2) sums[3]! += Math.abs(d);
    if (i > 3) sums[4]! += Math.abs(d - d1);
    a1 = a;
    b1 = b;
    c1 = c;
    d1 = d;
  }
  let order = 0;
  for (let next = 1; next <= Math.min(4, length - 1); next++) if (sums[next]! < sums[order]!) order = next;
  const residual = samples.slice();
  for (let n = 1; n <= order; n++) for (let i = length - 1; i >= n; i--) residual[i]! -= residual[i - 1]!;
  return { order, residual };
}

/** As a number without a sign: 0, -1, 1, -2, 2 and so on become 0, 1, 2, 3, 4. */
const folded = (value: number): number => (value << 1) ^ (value >> 31);

function plan(samples: Int32Array, bits: number): Plan {
  if (samples.every((value) => value === samples[0])) return { samples, bits, order: -1, residual: samples, partition: 0, parameters: [], size: bits };
  const { order, residual } = guess(samples);
  const length = samples.length;
  let finest = 0;
  while (finest < 6 && length % (2 << finest) === 0 && length >> (finest + 1) > order) finest++;
  let sums = new Array<number>(1 << finest).fill(0);
  for (let part = 0, i = order; part < sums.length; part++) {
    let sum = 0;
    for (const end = ((part + 1) * length) >> finest; i < end; i++) sum += folded(residual[i]!);
    sums[part] = sum;
  }
  let best: Pick<Plan, "partition" | "parameters" | "size"> = { partition: 0, parameters: [], size: Infinity };
  // Two parts that lie beside each other are one part of the next coarser cut.
  for (let partition = finest; partition >= 0; partition--, sums = Array.from({ length: sums.length / 2 }, (_, i) => sums[i * 2]! + sums[i * 2 + 1]!)) {
    const parameters: number[] = [];
    let total = 6 + order * bits;
    sums.forEach((sum, part) => {
      const count = (length >> partition) - (part ? 0 : order);
      const parameter = Math.max(0, Math.min(29, Math.floor(Math.log2(sum / count + 1e-9))));
      const [low, high] = [count * (parameter + 1) + sum / 2 ** parameter, count * (parameter + 2) + sum / 2 ** (parameter + 1)];
      parameters.push(high < low ? parameter + 1 : parameter);
      total += 5 + Math.min(low, high);
    });
    if (total <= best.size) best = { partition, parameters, size: total };
  }
  return { samples, bits, order, residual, ...best };
}

function writePlan(out: Bits, { samples, bits, order, residual, partition, parameters, size }: Plan): void {
  if (order < 0) {
    out.write(0, 8);
    return out.write(samples[0]!, bits);
  }
  if (size >= samples.length * bits) {
    out.write(0b00000010, 8);
    return samples.forEach((value) => out.write(value, bits));
  }
  out.write((0b001000 | order) << 1, 8);
  for (let i = 0; i < order; i++) out.write(samples[i]!, bits);
  out.write(1, 2);
  out.write(partition, 4);
  const length = samples.length >> partition;
  parameters.forEach((parameter, part) => {
    out.write(parameter, 5);
    for (let i = part ? part * length : order; i < (part + 1) * length; i++) {
      const value = folded(residual[i]!);
      out.unary(value >>> parameter);
      if (parameter) out.write(value & ((1 << parameter) - 1), parameter);
    }
  });
}

export function writeFlac(pcm: Pcm, bits: 16 | 24, onProgress: (value: number) => void = () => {}): Blob {
  const { channels } = pcm;
  const length = lengthOf(pcm);
  const out = new Bits();
  for (const letter of "fLaC") out.write(letter.charCodeAt(0), 8);
  out.write(0x80, 8);
  out.write(34, 24);
  out.write(BLOCK, 16);
  out.write(BLOCK, 16);
  out.write(0, 24);
  out.write(0, 24);
  out.write(pcm.rate, 20);
  out.write(channels.length - 1, 3);
  out.write(bits - 1, 5);
  out.write(Math.floor(length / 2 ** 32), 4);
  out.write(length % 2 ** 32, 32);
  // No checksum of the sound, which the format allows.
  for (let i = 0; i < 16; i++) out.write(0, 8);

  for (let at = 0, frame = 0; at < length; at += BLOCK, frame++) {
    const parts = channels.map((channel) => toIntegers(channel.subarray(at, at + BLOCK), bits));
    const size = parts[0]!.length;
    let plans = parts.map((part) => plan(part, bits));
    let layout = channels.length - 1;
    if (parts.length === 2) {
      const [left, right] = parts as [Int32Array, Int32Array];
      const middle = plan(left.map((value, i) => (value + right[i]!) >> 1), bits);
      const side = plan(left.map((value, i) => value - right[i]!), bits + 1);
      const [l, r] = plans as [Plan, Plan];
      const ways = [[1, l, r], [8, l, side], [9, side, r], [10, middle, side]] as const;
      const [code, first, second] = ways.reduce((a, b) => (b[1].size + b[2].size < a[1].size + a[2].size ? b : a));
      [layout, plans] = [code, [first, second]];
    }
    const start = out.size;
    out.write(0xfff8, 16);
    out.write(size === BLOCK ? 12 : 7, 4);
    out.write(0, 4);
    out.write(layout, 4);
    out.write(bits === 16 ? 4 : 6, 3);
    out.write(0, 1);
    // The number of the frame, written the way UTF-8 writes letters.
    for (const byte of new TextEncoder().encode(frame < 0xd800 ? String.fromCodePoint(frame) : "")) out.write(byte, 8);
    if (frame >= 0xd800) for (const byte of longNumber(frame)) out.write(byte, 8);
    if (size !== BLOCK) out.write(size - 1, 16);
    out.write(crc8(out.view(start)), 8);
    for (const each of plans) writePlan(out, each);
    out.align();
    out.write(crc16(out.view(start)), 16);
    if (frame % 64 === 0) onProgress(at / length);
  }
  return new Blob([out.view() as Uint8Array<ArrayBuffer>], { type: "audio/flac" });
}

/** Numbers that UTF-8 leaves out, or that are too large for it. */
function longNumber(value: number): number[] {
  const rest: number[] = [];
  const count = value < 0x10000 ? 2 : value < 0x200000 ? 3 : value < 0x4000000 ? 4 : 5;
  for (let i = 0; i < count; i++, value = Math.floor(value / 64)) rest.unshift(0x80 | (value & 63));
  return [((0xff00 >> (count + 1)) & 0xff) | value, ...rest];
}
