import { scaledSize, scaleToSide } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { pixels, scaledPixels, type Surface } from "./canvas";
import { PLAIN_SLIDERS, type Adjustments, type PhotoFilter, type Sliders } from "./look";
import { sampler, soften } from "./smooth";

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

/** All choices about light and color that treat every pixel alike, in one step, so that nothing is rounded in between. */
export function colorMatrix({ brightness, contrast, saturation, warmth, tint, filter, strength }: Adjustments): Matrix {
  const light = 1 + brightness / 125;
  const warm = warmth / 400;
  const steps = [
    scaled(light, light, light, brightness * 0.25),
    contrasted(contrast < 0 ? 1 + contrast / 130 : 1 + contrast / 80),
    saturated(1 + saturation / 100),
    scaled(1 + warm, 1 - tint / 500, 1 - warm),
    FILTERS[filter].map((value, i) => SAME[i]! + ((value - SAME[i]!) * strength) / 100),
  ];
  return steps.reduce(chain);
}

/** A new brightness for each old one. It never turns around, so that a picture keeps its shading. */
export function toneCurve({ highlights, shadows, whites, blacks }: Pick<Sliders, "highlights" | "shadows" | "whites" | "blacks">): Uint8ClampedArray {
  const lift = (shadows / 100) * (shadows > 0 ? 1.9 : 0.95);
  const push = (highlights / 100) * (highlights > 0 ? 0.95 : 1.9);
  const [black, white] = [(blacks / 100) * 0.15, (whites / 100) * 0.15];
  return Uint8ClampedArray.from({ length: 256 }, (_, i) => {
    let v = i / 255;
    v = black > 0 ? black + v * (1 - black) : (v + black) / (1 + black);
    v = white > 0 ? v / (1 - white) : v * (1 + white);
    v = clamp(v, 0, 1);
    return 255 * (v + lift * v * (1 - v) ** 3 + push * v ** 3 * (1 - v));
  });
}

export function adjust(source: Surface, op: Adjustments): Surface {
  const image = pixels(source);
  const { data } = image;
  if (op.noise > 0) calm(image, op.noise);
  const matrix = colorMatrix(op);
  if (matrix.some((value, i) => Math.abs(value - SAME[i]!) > 1e-6)) recolor(data, matrix);
  if (op.highlights || op.shadows || op.whites || op.blacks) {
    const curve = toneCurve(op);
    for (let at = 0; at < data.length; at += 4) for (let c = 0; c < 3; c++) data[at + c] = curve[data[at + c]!]!;
  }
  if (op.vibrance) enliven(data, op.vibrance / 100);
  if (op.clarity) clear(image, op.clarity / 100);
  if (op.sharpness > 0) sharpen(image, op.sharpness / 60);
  if (op.vignette) shade(image, op.vignette / 100);
  source.ctx.putImageData(image, 0, 0);
  return source;
}

const lightOf = (data: Uint8ClampedArray, at: number) => data[at]! * LIGHT[0] + data[at + 1]! * LIGHT[1] + data[at + 2]! * LIGHT[2];

function recolor(data: Uint8ClampedArray, m: Matrix): void {
  const [a, b, c, d, e, f, g, h, i, j, k, l] = m as [number, number, number, number, number, number, number, number, number, number, number, number];
  for (let at = 0; at < data.length; at += 4) {
    const red = data[at]!;
    const green = data[at + 1]!;
    const blue = data[at + 2]!;
    data[at] = red * a + green * b + blue * c + d;
    data[at + 1] = red * e + green * f + blue * g + h;
    data[at + 2] = red * i + green * j + blue * k + l;
  }
}

/** More color where there is little, so that skin and what is colorful already stay as they are. */
function enliven(data: Uint8ClampedArray, amount: number): void {
  for (let at = 0; at < data.length; at += 4) {
    const most = Math.max(data[at]!, data[at + 1]!, data[at + 2]!);
    const least = Math.min(data[at]!, data[at + 1]!, data[at + 2]!);
    if (most === least) continue;
    const by = amount * (1 - (most - least) / most);
    const light = lightOf(data, at);
    for (let c = 0; c < 3; c++) data[at + c] = data[at + c]! + (data[at + c]! - light) * by;
  }
}

/** Sets each part apart from what lies around it, mostly in the middle tones. Measured on a small copy, since it is about large shapes. */
function clear({ data, width, height }: ImageData, amount: number): void {
  const small = scaledSize({ width, height }, scaleToSide({ width, height }, 400));
  const [stepX, stepY] = [width / small.width, height / small.height];
  const light = new Float32Array(small.width * small.height);
  for (let y = 0, i = 0; y < small.height; y++) {
    for (let x = 0; x < small.width; x++, i++) light[i] = lightOf(data, (Math.floor((y + 0.5) * stepY) * width + Math.floor((x + 0.5) * stepX)) * 4);
  }
  const around = sampler(soften(light, small.width, small.height, Math.max(1, Math.round(Math.max(small.width, small.height) / 50))), small.width, small.height, width, height);
  for (let y = 0, at = 0; y < height; y++) {
    for (let x = 0; x < width; x++, at += 4) {
      const own = lightOf(data, at);
      const middle = (4 * own * (255 - own)) / 65_025;
      const by = amount * 0.7 * middle * clamp(own - around(x, y), -60, 60);
      for (let c = 0; c < 3; c++) data[at + c] = data[at + c]! + by;
    }
  }
}

/** Evens out small differences and leaves edges alone: first along each row, then along each column. */
function calm({ data, width, height }: ImageData, strength: number): void {
  const reach = 2;
  const spread = 6 + strength * 0.5;
  /** How much a neighbor counts, by how different its color is. */
  const weights = Float32Array.from({ length: 766 }, (_, difference) => Math.exp(-((difference / 3) ** 2) / (2 * spread ** 2)));
  for (const [step, inLine, length] of [[4, height, width], [width * 4, width, height]] as const) {
    const before = data.slice();
    const next = step === 4 ? width * 4 : 4;
    for (let line = 0; line < inLine; line++) {
      for (let i = 0, at = line * next; i < length; i++, at += step) {
        const red = before[at]!;
        const green = before[at + 1]!;
        const blue = before[at + 2]!;
        let [r, g, b, total] = [0, 0, 0, 0];
        for (let k = Math.max(-reach, -i); k <= Math.min(reach, length - 1 - i); k++) {
          const other = at + k * step;
          const weight = weights[Math.abs(before[other]! - red) + Math.abs(before[other + 1]! - green) + Math.abs(before[other + 2]! - blue)]!;
          r += before[other]! * weight;
          g += before[other + 1]! * weight;
          b += before[other + 2]! * weight;
          total += weight;
        }
        data[at] = r / total;
        data[at + 1] = g / total;
        data[at + 2] = b / total;
      }
    }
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

/** Darker towards the corners, or lighter for an amount below 0. */
function shade({ data, width, height }: ImageData, amount: number): void {
  for (let y = 0, at = 0; y < height; y++) {
    const down = (2 * (y + 0.5)) / height - 1;
    for (let x = 0; x < width; x++, at += 4) {
      const across = (2 * (x + 0.5)) / width - 1;
      const far = clamp((Math.sqrt((across * across + down * down) / 2) - 0.35) / 0.65, 0, 1);
      const by = amount * far * far * (3 - 2 * far);
      for (let c = 0; c < 3; c++) data[at + c] = amount > 0 ? data[at + c]! * (1 - by * 0.85) : data[at + c]! + (255 - data[at + c]!) * -by * 0.85;
    }
  }
}

/** Which sliders would make a photo better: its full range from dark to light, a balanced middle, and no color cast. */
export function autoSliders({ data }: Pick<ImageData, "data">): Sliders {
  const counts = new Uint32Array(256);
  const sums = [0, 0, 0];
  let [colorful, seen, pale] = [0, 0, 0];
  for (let at = 0; at < data.length; at += 4) {
    if (data[at + 3]! < 128) continue;
    counts[Math.round(lightOf(data, at))]!++;
    seen++;
    const most = Math.max(data[at]!, data[at + 1]!, data[at + 2]!);
    const saturation = most ? (most - Math.min(data[at]!, data[at + 1]!, data[at + 2]!)) / most : 0;
    colorful += saturation;
    // A cast shows on what should be gray. Grass and sky are not a mistake.
    if (saturation > 0.25) continue;
    pale++;
    for (let c = 0; c < 3; c++) sums[c]! += data[at + c]!;
  }
  if (!seen) return PLAIN_SLIDERS;
  /** The brightness that a part of the pixels is below. */
  const below = (part: number) => {
    let count = 0;
    return counts.findIndex((n) => (count += n) >= part * seen) / 255;
  };
  const [dark, middle, light] = [below(0.005), below(0.5), below(0.995)];
  // A photo that is only gray has no cast to take away, and one with hardly any range is meant to be flat.
  const range = light - dark;
  if (range < 0.05) return PLAIN_SLIDERS;
  const color = colorful / seen;
  // The ends of the range are moved out first. What is still missing in the middle after that is up to the brightness and the shadows.
  const blacks = Math.min(1, (dark / 0.15) * 0.45);
  const whites = Math.min(1, ((1 - light) / 0.15) * 0.7);
  const after = (middle - blacks * 0.15) / (1 - blacks * 0.15) / (1 - whites * 0.15);
  const missing = clamp(0.46 - after, -0.3, 0.3);
  const [red, green, blue] = sums.map((value) => value / Math.max(1, pale)) as [number, number, number];
  const gray = (red + green + blue) / 3;
  const cast = color >= 0.03 && gray > 0 && pale > seen * 0.1;
  return {
    ...PLAIN_SLIDERS,
    blacks: -Math.round(blacks * 100),
    whites: Math.round(whites * 100),
    shadows: Math.round(clamp(missing * 200, 0, 50)),
    highlights: -Math.round(clamp(-missing * 220, 0, 60)),
    brightness: Math.round(clamp((missing * 65) / Math.max(0.2, after), -10, 45)),
    warmth: cast ? Math.round(clamp((-(red - blue) / gray) * 40, -12, 12)) : 0,
    tint: cast ? Math.round(clamp(((green - (red + blue) / 2) / gray) * 60, -10, 10)) : 0,
    vibrance: color < 0.03 ? 0 : Math.round(clamp((0.4 - color) * 80, 0, 25)),
    clarity: 10,
    sharpness: 15,
  };
}

/** The same for a picture, from a small copy of it. */
export const autoLook = (picture: Surface): Sliders =>
  autoSliders(scaledPixels(picture, scaledSize(picture.canvas, scaleToSide(picture.canvas, 256))));
