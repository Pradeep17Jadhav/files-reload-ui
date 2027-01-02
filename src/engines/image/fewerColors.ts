import { clamp } from "../../lib/numbers";

/** How many colors a PNG keeps at a quality below 100. Above 75 more would not fit into a palette. */
export const colorsAt = (quality: number): number => clamp(Math.round(256 * 2 ** ((quality - 75) / 13)), 8, 256);

/** Whether the picture has more colors than that. */
function hasMore({ data }: ImageData, colors: number): boolean {
  const seen = new Set<number>();
  for (const word of new Uint32Array(data.buffer, data.byteOffset, data.length / 4)) if (!seen.has(word) && seen.add(word).size > colors) return true;
  return false;
}

/** This many pixels tell enough about the colors of a picture. */
const SAMPLE = 250_000;
/** Less than all of the mistake is passed on, which keeps the grain of even areas low. */
const SPREAD = 0.8;

/** Every so many pixels, without a clear one. The step is odd, so that it does not follow the columns. */
function sampleOf(data: Uint8ClampedArray, clear: boolean): Uint8Array {
  const count = data.length / 4;
  const step = count <= SAMPLE ? 1 : Math.floor(count / SAMPLE) | 1;
  const out = new Uint8Array(Math.ceil(count / step) * 4);
  let to = 0;
  for (let i = 0; i < data.length; i += step * 4) {
    if (clear && data[i + 3] === 0) continue;
    out.set(data.subarray(i, i + 4), to);
    to += 4;
  }
  return out.subarray(0, to);
}

/** How far two colors are from each other, as it is seen: green counts most, and the color of what is nearly clear hardly at all. */
const distance = (dr: number, dg: number, db: number, da: number, a: number): number => (dr * dr * 2 + dg * dg * 4 + db * db * 3) * ((a * a) / 65_025) + da * da * 4;

/** The place of the nearest color in a flat list of them. */
function nearestIn(flat: Float32Array, r: number, g: number, b: number, a: number): number {
  let best = 0;
  let least = Infinity;
  for (let i = 0; i < flat.length; i += 4) {
    const far = distance(flat[i]! - r, flat[i + 1]! - g, flat[i + 2]! - b, flat[i + 3]! - a, a);
    if (far < least) { best = i; least = far; }
  }
  return best;
}

/** Moves each color to the middle of the pixels that use it. The first guess is fast but coarse. */
function settle(flat: Float32Array, sample: Uint8Array, rounds: number): void {
  const step = Math.max(1, Math.floor(sample.length / 4 / 50_000)) * 4;
  for (let round = 0; round < rounds; round++) {
    const sums = new Float64Array((flat.length / 4) * 5);
    for (let i = 0; i < sample.length; i += step) {
      const [r, g, b, a] = [sample[i]!, sample[i + 1]!, sample[i + 2]!, sample[i + 3]!];
      const to = (nearestIn(flat, r, g, b, a) / 4) * 5;
      sums[to]! += r * a;
      sums[to + 1]! += g * a;
      sums[to + 2]! += b * a;
      sums[to + 3]! += a;
      sums[to + 4]!++;
    }
    for (let i = 0; i < flat.length; i += 4) {
      const from = (i / 4) * 5;
      const weight = sums[from + 3]!;
      if (!weight) continue;
      for (let k = 0; k < 3; k++) flat[i + k] = sums[from + k]! / weight;
      flat[i + 3] = weight / sums[from + 4]!;
    }
  }
}

/** Colors that fill much of a picture, such as a white background, stay exactly as they are. */
function keepLargeAreas(flat: Float32Array, sample: Uint8Array): void {
  const words = new Uint32Array(sample.buffer, 0, sample.length / 4);
  const counts = new Map<number, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  const large = [...counts].filter(([, count]) => count > words.length / 100).sort((a, b) => b[1] - a[1]);
  const fixed = new Set<number>();
  for (const [word] of large) {
    const color = new Uint8Array(Uint32Array.of(word).buffer);
    const at = nearestIn(flat, color[0]!, color[1]!, color[2]!, color[3]!);
    if (fixed.has(at)) continue;
    flat.set(color, at);
    fixed.add(at);
  }
}

/**
 * The same picture with few colors, which a PNG can store in far less room. What a color is off is made up for
 * by the pixels around it (Floyd and Steinberg), so that skies and skin do not turn into stripes. A drawing that
 * has no more colors than that comes back as it is.
 */
export async function fewerColors(image: ImageData, colors: number): Promise<ImageData> {
  const { data, width, height } = image;
  if (!hasMore(image, colors)) return image;
  const { quantize } = await import("gifenc");
  let alpha = false;
  for (let i = 3; i < data.length && !alpha; i += 4) alpha = data[i] !== 255;
  const sample = sampleOf(data, alpha);
  const out = new ImageData(width, height);
  if (!sample.length) return out;
  const first = quantize(sample, colors - (alpha ? 1 : 0), { format: alpha ? "rgba4444" : "rgb565" });
  const settled = Float32Array.from(first.flatMap(([r, g, b, a = 255]) => [r!, g!, b!, a]));
  settle(settled, sample, 3);
  keepLargeAreas(settled, sample);
  // What is clear has a place of its own, which soft edges fade into.
  const flat = Float32Array.from([...settled, ...(alpha ? [0, 0, 0, 0] : [])], Math.round);

  /** The nearest color for each small step, looked for once. */
  const known = new Int16Array(1 << 20).fill(-1);
  const nearest = (r: number, g: number, b: number, a: number): number => {
    const key = alpha ? ((r >> 3) << 15) | ((g >> 3) << 10) | ((b >> 3) << 5) | (a >> 3) : ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
    return known[key]! >= 0 ? known[key]! : (known[key] = nearestIn(flat, r, g, b, a));
  };

  const to = out.data;
  // The mistakes of this row and the next, with a pixel of room at each end.
  let now = new Float32Array((width + 2) * 4);
  let next = new Float32Array((width + 2) * 4);
  const seen = [0, 0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      if (data[at + 3] === 0) continue;
      const e = (x + 1) * 4;
      for (let k = 0; k < 4; k++) {
        const value = data[at + k]! + now[e + k]! * SPREAD;
        seen[k] = value < 0 ? 0 : value > 255 ? 255 : value;
      }
      const color = nearest(seen[0]!, seen[1]!, seen[2]!, alpha ? seen[3]! : 255);
      for (let k = 0; k < (alpha ? 4 : 3); k++) {
        const off = seen[k]! - flat[color + k]!;
        now[e + 4 + k]! += off * 0.4375;
        next[e - 4 + k]! += off * 0.1875;
        next[e + k]! += off * 0.3125;
        next[e + 4 + k]! += off * 0.0625;
      }
      to[at] = flat[color]!;
      to[at + 1] = flat[color + 1]!;
      to[at + 2] = flat[color + 2]!;
      to[at + 3] = flat[color + 3]!;
    }
    [now, next] = [next, now.fill(0)];
  }
  return out;
}
