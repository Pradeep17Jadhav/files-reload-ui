import type { Quad, Size, Spot } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { fromPixels, pixels, release, type Surface } from "./canvas";

export type PaperLook = "photo" | "color" | "gray" | "ink";

const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

/** The size of the sheet when it is looked at from above. */
export function sheetSize([a, b, c, d]: Quad): Size {
  return { width: Math.max(1, Math.round(Math.max(distance(a, b), distance(d, c)))), height: Math.max(1, Math.round(Math.max(distance(a, d), distance(b, c)))) };
}

/** Eight numbers that lead from a unit square to the four corners. */
function projection([a, b, c, d]: Quad): [number, number, number, number, number, number, number, number] {
  const [dx1, dx2, sx] = [b.x - c.x, d.x - c.x, a.x - b.x + c.x - d.x];
  const [dy1, dy2, sy] = [b.y - c.y, d.y - c.y, a.y - b.y + c.y - d.y];
  const bottom = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / bottom;
  const h = (dx1 * sy - sx * dy1) / bottom;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h];
}

/** Takes a sheet out of a photo and lays it flat. */
export function straighten(source: Surface, corners: Quad): Surface {
  const { data, width: w, height: h } = pixels(source);
  release(source);
  const quad = corners.map(({ x, y }) => ({ x: x * w, y: y * h })) as Quad;
  const { width, height } = sheetSize(quad);
  const [a, b, c, d, e, f, g, i] = projection(quad);
  const out = new ImageData(width, height);
  for (let y = 0, at = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++, at += 4) {
      const u = (x + 0.5) / width;
      const z = g * u + i * v + 1;
      const fromX = clamp((a * u + b * v + c) / z - 0.5, 0, w - 1);
      const fromY = clamp((d * u + e * v + f) / z - 0.5, 0, h - 1);
      const [left, top] = [Math.floor(fromX), Math.floor(fromY)];
      const [partX, partY] = [fromX - left, fromY - top];
      const one = (top * w + left) * 4;
      const two = left + 1 < w ? one + 4 : one;
      const down = top + 1 < h ? w * 4 : 0;
      for (let channel = 0; channel < 4; channel++) {
        const upper = data[one + channel]! * (1 - partX) + data[two + channel]! * partX;
        const lower = data[one + down + channel]! * (1 - partX) + data[two + down + channel]! * partX;
        out.data[at + channel] = upper * (1 - partY) + lower * partY;
      }
    }
  }
  return fromPixels(out);
}

/** About this many squares along the longer side are measured to know how light falls on the paper. */
const SQUARES = 40;

/** Makes paper white, whatever shadows lie on it, and keeps what is written there. */
export function cleanPaper(source: Surface, look: PaperLook): Surface {
  if (look === "photo") return source;
  const image = pixels(source);
  const { data, width, height } = image;
  const cell = Math.max(8, Math.ceil(Math.max(width, height) / SQUARES));
  const across = Math.ceil(width / cell);
  const down = Math.ceil(height / cell);
  const paper = [0, 1, 2].map((channel) => paperLight(image, channel, cell, across, down));
  for (let y = 0, at = 0; y < height; y++) {
    const cellY = clamp((y + 0.5) / cell - 0.5, 0, down - 1);
    const top = Math.floor(cellY);
    const partY = cellY - top;
    const below = Math.min(down - 1, top + 1) * across;
    for (let x = 0; x < width; x++, at += 4) {
      const cellX = clamp((x + 0.5) / cell - 0.5, 0, across - 1);
      const left = Math.floor(cellX);
      const partX = cellX - left;
      const right = Math.min(across - 1, left + 1);
      for (let channel = 0; channel < 3; channel++) {
        const grid = paper[channel]!;
        const upper = grid[top * across + left]! * (1 - partX) + grid[top * across + right]! * partX;
        const lower = grid[below + left]! * (1 - partX) + grid[below + right]! * partX;
        // A little over white, so that the grain of the paper goes away.
        data[at + channel] = (data[at + channel]! / (upper * (1 - partY) + lower * partY)) * 268;
      }
      if (look === "color") continue;
      const light = data[at]! * 0.299 + data[at + 1]! * 0.587 + data[at + 2]! * 0.114;
      // Black on white, with a short way between so that letters keep smooth edges.
      const value = look === "ink" ? clamp((light - 135) / 70, 0, 1) * 255 : light;
      data[at] = data[at + 1] = data[at + 2] = value;
    }
  }
  source.ctx.putImageData(image, 0, 0);
  return source;
}

/** How light the empty paper is in each square. */
function paperLight({ data, width, height }: ImageData, channel: number, cell: number, across: number, down: number): Float32Array {
  const light = new Float32Array(across * down);
  const step = Math.max(1, Math.floor(cell / 12));
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      const counts = new Uint16Array(256);
      let total = 0;
      for (let y = row * cell; y < Math.min(height, (row + 1) * cell); y += step) {
        for (let x = column * cell; x < Math.min(width, (column + 1) * cell); x += step) {
          counts[data[(y * width + x) * 4 + channel]!]!++;
          total++;
        }
      }
      // Lighter than most of the square, since the rest is writing.
      let [value, seen] = [255, 0];
      while (value > 0 && (seen += counts[value]!) < total * 0.15) value--;
      light[row * across + column] = value;
    }
  }
  // Squares inside a picture or a black bar know nothing about the paper, so they follow their lighter neighbors.
  const sorted = light.slice().sort();
  const usual = sorted[Math.floor(sorted.length * 0.75)]!;
  return smooth(lightest(light, across, down).map((value) => Math.max(value, usual * 0.45, 20)), across, down);
}

type Grid = Float32Array<ArrayBufferLike>;

function around(grid: Grid, across: number, down: number, combine: (values: number[]) => number): Grid {
  return grid.map((_, at) => {
    const values: number[] = [];
    const [x, y] = [at % across, Math.floor(at / across)];
    for (let row = Math.max(0, y - 1); row <= Math.min(down - 1, y + 1); row++) {
      for (let column = Math.max(0, x - 1); column <= Math.min(across - 1, x + 1); column++) values.push(grid[row * across + column]!);
    }
    return combine(values);
  });
}
const lightest = (grid: Grid, across: number, down: number) => around(grid, across, down, (values) => Math.max(...values));
const smooth = (grid: Grid, across: number, down: number) => around(grid, across, down, (values) => values.reduce((a, b) => a + b, 0) / values.length);
