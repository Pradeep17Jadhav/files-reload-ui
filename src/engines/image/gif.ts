import { AppError } from "../../lib/errors";

interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
  /** In milliseconds. */
  delay: number;
  /** What happens to the frame before the next one: 2 clears it, 3 brings back what was there. */
  after: number;
  clear: number;
  palette: Uint8Array;
  interlaced: boolean;
  dataAt: number;
}

export interface MovingGif {
  width: number;
  height: number;
  /** How often it repeats. 0 is forever, -1 is not at all. */
  repeat: number;
  frames: Frame[];
}

/** Finds the frames, without unpacking their pixels. A file that was cut off keeps the frames it still has. */
export function readGif(b: Uint8Array): MovingGif {
  const u16 = (at: number) => b[at]! | (b[at + 1]! << 8);
  const colors = (packed: number) => (packed & 0x80 ? 3 << ((packed & 7) + 1) : 0);
  const gif: MovingGif = { width: u16(6), height: u16(8), repeat: -1, frames: [] };
  let at = 13 + colors(b[10]!);
  const shared = b.subarray(13, at);
  const skip = () => { while (b[at]) at += b[at]! + 1; at++; };
  let delay = 0;
  let after = 0;
  let clear = -1;
  while (at < b.length) {
    const block = b[at];
    if (block === 0x21) {
      if (b[at + 1] === 0xf9) {
        const packed = b[at + 3]!;
        after = (packed >> 2) & 7;
        clear = packed & 1 ? b[at + 6]! : -1;
        delay = u16(at + 4) * 10;
      } else if (b[at + 1] === 0xff && String.fromCharCode(...b.subarray(at + 3, at + 14)) === "NETSCAPE2.0") gif.repeat = u16(at + 16);
      at += 2;
      skip();
    } else if (block === 0x2c) {
      const packed = b[at + 9]!;
      const own = colors(packed);
      const dataAt = at + 10 + own;
      gif.frames.push({
        x: u16(at + 1), y: u16(at + 3), width: u16(at + 5), height: u16(at + 7), delay, after, clear,
        palette: own ? b.subarray(at + 10, dataAt) : shared, interlaced: (packed & 0x40) !== 0, dataAt,
      });
      at = dataAt + 1;
      skip();
      delay = 0;
      after = 0;
      clear = -1;
    } else break;
  }
  if (!gif.frames.length || !gif.width || !gif.height) throw new AppError("damaged");
  return gif;
}

/** The LZW packing of GIF: codes of 3 to 12 bits, each standing for a row of pixels seen before. */
function unpack(b: Uint8Array, at: number, count: number): Uint8Array {
  const out = new Uint8Array(count);
  const bits = b[at++]!;
  const reset = 1 << bits;
  const prefix = new Uint16Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4097);
  for (let i = 0; i < reset; i++) suffix[i] = i;
  let next = reset + 2;
  let size = bits + 1;
  let last = -1;
  let first = 0;
  let held = 0;
  let have = 0;
  let left = 0;
  for (let o = 0; o < count; ) {
    while (have < size) {
      if (!left) {
        left = b[at++] ?? 0;
        if (!left) return out;
      }
      held |= (b[at++] ?? 0) << have;
      have += 8;
      left--;
    }
    let code = held & ((1 << size) - 1);
    held >>= size;
    have -= size;
    if (code === reset) {
      next = reset + 2;
      size = bits + 1;
      last = -1;
      continue;
    }
    if (code === reset + 1) return out;
    const now = code;
    let top = 0;
    if (code >= next) {
      if (last < 0) return out;
      stack[top++] = first;
      code = last;
    }
    while (code >= reset) {
      stack[top++] = suffix[code]!;
      code = prefix[code]!;
    }
    first = suffix[code]!;
    stack[top++] = first;
    while (top && o < count) out[o++] = stack[--top]!;
    if (last >= 0 && next < 4096) {
      prefix[next] = last;
      suffix[next++] = first;
      if (next === 1 << size && size < 12) size++;
    }
    last = now;
  }
  return out;
}

/** Each moment of the animation as a whole picture. The same memory is used for all of them. */
export function* drawFrames(b: Uint8Array, gif: MovingGif): Generator<{ image: ImageData; delay: number }> {
  const { width, height } = gif;
  const image = new ImageData(width, height);
  const words = new Uint32Array(image.data.buffer);
  for (const frame of gif.frames) {
    const { palette, clear, after } = frame;
    const before = after === 3 ? words.slice() : null;
    const indexes = unpack(b, frame.dataAt, frame.width * frame.height);
    const rows = frame.interlaced
      ? [[0, 8], [4, 8], [2, 4], [1, 2]].flatMap(([start, step]) => Array.from({ length: Math.max(0, Math.ceil((frame.height - start!) / step!)) }, (_, i) => start! + i * step!))
      : null;
    for (let row = 0, i = 0; row < frame.height; row++) {
      const y = frame.y + (rows ? rows[row]! : row);
      for (let x = frame.x; x < frame.x + frame.width; x++, i++) {
        const color = indexes[i]!;
        if (color === clear || x >= width || y >= height) continue;
        words[y * width + x] = (0xff000000 | (palette[color * 3 + 2]! << 16) | (palette[color * 3 + 1]! << 8) | palette[color * 3]!) >>> 0;
      }
    }
    yield { image, delay: frame.delay };
    if (before) words.set(before);
    else if (after === 2) {
      for (let y = frame.y; y < Math.min(height, frame.y + frame.height); y++) words.fill(0, y * width + frame.x, y * width + Math.min(width, frame.x + frame.width));
    }
  }
}

/** Writes solid frames one after the other. What does not change from one to the next is left out, which saves most of the size. */
export async function gifWriter(repeat: number, colors: number) {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const gif = GIFEncoder();
  let last: Uint32Array | null = null;
  return {
    add({ data, width, height }: ImageData, delay: number): void {
      const palette = quantize(data, colors);
      const index = applyPalette(data, palette);
      const words = new Uint32Array(data.buffer.slice(0));
      const clear = palette.length;
      if (last) {
        palette.push([0, 0, 0]);
        for (let i = 0; i < words.length; i++) if (words[i] === last[i]) index[i] = clear;
      }
      gif.writeFrame(index, width, height, { palette, delay, repeat, dispose: 1, ...(last ? { transparent: true, transparentIndex: clear } : {}) });
      last = words;
    },
    end(): Uint8Array<ArrayBuffer> {
      gif.finish();
      return new Uint8Array(gif.bytes());
    },
  };
}
