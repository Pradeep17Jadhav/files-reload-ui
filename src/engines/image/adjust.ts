import { clamp } from "../../lib/numbers";
import { pixels, type Surface } from "./canvas";

export type PhotoFilter = "none" | "vivid" | "warm" | "cool" | "fade" | "mono" | "noir" | "sepia";

export interface Adjustments {
  /** Each from -100 to 100, where 0 changes nothing. */
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  /** 0 to 100. */
  sharpness: number;
  filter: PhotoFilter;
  /** How much of the filter, 0 to 100. */
  strength: number;
}

/** Three rows for red, green and blue, each with its parts of red, green and blue, and something to add. */
type Matrix = readonly number[];
const SAME: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const LIGHT = [0.2126, 0.7152, 0.0722] as const;

/** `next` after `first`. */
function chain(first: Matrix, next: Matrix): Matrix {
  const out: number[] = [];
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 4; column++) {
      let value = column === 3 ? next[row * 4 + 3]! : 0;
      for (let i = 0; i < 3; i++) value += next[row * 4 + i]! * first[i * 4 + column]!;
      out.push(value);
    }
  }
  return out;
}

const scaled = (red: number, green: number, blue: number, plus = 0): Matrix => [red, 0, 0, plus, 0, green, 0, plus, 0, 0, blue, plus];
/** Around the middle, so that dark gets darker and light gets lighter. */
const contrasted = (by: number): Matrix => scaled(by, by, by, 127.5 * (1 - by));
/** 0 is gray, 1 changes nothing. */
const saturated = (by: number): Matrix => [0, 1, 2].flatMap((row) => [...LIGHT.map((part, i) => part * (1 - by) + (i === row ? by : 0)), 0]);

const FILTERS: Record<PhotoFilter, Matrix> = {
  none: SAME,
  vivid: chain(saturated(1.45), contrasted(1.12)),
  warm: chain(scaled(1.1, 1.02, 0.86), saturated(1.1)),
  cool: chain(scaled(0.9, 1, 1.12), saturated(0.95)),
  fade: chain(chain(saturated(0.7), contrasted(0.78)), scaled(1, 1, 1, 18)),
  mono: saturated(0),
  noir: chain(saturated(0), contrasted(1.45)),
  sepia: [0.393, 0.769, 0.189, 0, 0.349, 0.686, 0.168, 0, 0.272, 0.534, 0.131, 0],
};

/** All choices about light and color in one step, so that nothing is rounded in between. */
export function colorMatrix({ brightness, contrast, saturation, warmth, filter, strength }: Adjustments): Matrix {
  const light = 1 + brightness / 125;
  const warm = warmth / 400;
  const steps = [
    scaled(light, light, light, brightness * 0.25),
    contrasted(contrast < 0 ? 1 + contrast / 130 : 1 + contrast / 80),
    saturated(1 + saturation / 100),
    scaled(1 + warm, 1, 1 - warm),
    FILTERS[filter].map((value, i) => SAME[i]! + ((value - SAME[i]!) * strength) / 100),
  ];
  return steps.reduce(chain);
}

export function adjust(source: Surface, op: Adjustments): Surface {
  const matrix = colorMatrix(op);
  const image = pixels(source);
  if (matrix.some((value, i) => Math.abs(value - SAME[i]!) > 1e-6)) recolor(image.data, matrix);
  if (op.sharpness > 0) sharpen(image, op.sharpness / 60);
  source.ctx.putImageData(image, 0, 0);
  return source;
}

function recolor(data: Uint8ClampedArray, m: Matrix): void {
  const [a, b, c, d, e, f, g, h, i, j, k, l] = m as [number, number, number, number, number, number, number, number, number, number, number, number];
  for (let at = 0; at < data.length; at += 4) {
    const [red, green, blue] = [data[at]!, data[at + 1]!, data[at + 2]!];
    data[at] = red * a + green * b + blue * c + d;
    data[at + 1] = red * e + green * f + blue * g + h;
    data[at + 2] = red * i + green * j + blue * k + l;
  }
}

/** Adds what sets each pixel apart from those around it. */
function sharpen({ data, width, height }: ImageData, amount: number): void {
  const before = data.slice();
  const at = (x: number, y: number) => (clamp(y, 0, height - 1) * width + clamp(x, 0, width - 1)) * 4;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const here = (y * width + x) * 4;
      const [up, down, left, right] = [at(x, y - 1), at(x, y + 1), at(x - 1, y), at(x + 1, y)];
      for (let c = 0; c < 3; c++) {
        const own = before[here + c]!;
        data[here + c] = own + amount * (own - (before[up + c]! + before[down + c]! + before[left + c]! + before[right + c]!) / 4);
      }
    }
  }
}
