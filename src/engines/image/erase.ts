import { scaledSize, scaleToSide, type Area, type Size } from "../../lib/geometry";
import { pixels, release, surface, type Surface } from "./canvas";
import { drawLine, type Line } from "./stroke";

/**
 * Fills a hole with pieces from around it, after "Space-Time Completion of Video" (Wexler and others) and "PatchMatch"
 * (Barnes and others): each place in the hole looks for the piece of the picture that fits its surroundings best, first
 * on a tiny copy and then on larger and larger ones. The pieces are copied at full size, so the filling stays sharp.
 */

/** The search happens on a copy with sides up to this. */
const WORK_SIDE = 420;
/** Pieces are squares of 7 by 7 pixels. */
const REACH = 3;

export interface Filled {
  /** For each pixel, the number of the pixel whose surroundings go there. Outside of the hole it is the pixel itself. */
  from: Int32Array;
}

interface Level {
  width: number;
  height: number;
  /** Red, green and blue. */
  rgb: Float32Array;
  hole: Uint8Array;
}

/** Always the same numbers, so that the preview and the saved picture agree as far as they can. */
function numbers(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

/** Half the size. Colors only come from outside of the hole, wherever there are any. */
function half({ width, height, rgb, hole }: Level): Level {
  const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)];
  const small: Level = { width: w, height: h, rgb: new Float32Array(w * h * 3), hole: new Uint8Array(w * h) };
  for (let y = 0, to = 0; y < h; y++) {
    for (let x = 0; x < w; x++, to++) {
      let [known, r, g, b, all, ar, ag, ab] = [0, 0, 0, 0, 0, 0, 0, 0];
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const at = Math.min(height - 1, y * 2 + dy) * width + Math.min(width - 1, x * 2 + dx);
          ar += rgb[at * 3]!; ag += rgb[at * 3 + 1]!; ab += rgb[at * 3 + 2]!; all++;
          if (hole[at]) continue;
          r += rgb[at * 3]!; g += rgb[at * 3 + 1]!; b += rgb[at * 3 + 2]!; known++;
        }
      }
      // A pixel that is hidden in part counts as hidden, or the thing to erase would come back through its edge.
      small.hole[to] = known < 4 ? 1 : 0;
      small.rgb.set(known ? [r / known, g / known, b / known] : [ar / all, ag / all, ab / all], to * 3);
    }
  }
  return small;
}

/** Colors from the edge of the hole to its middle, as a first guess. */
function guess({ width, height, rgb, hole }: Level): void {
  const open = hole.slice();
  let left = 0;
  for (const value of open) left += value;
  while (left) {
    const ring: [at: number, r: number, g: number, b: number][] = [];
    for (let y = 0, at = 0; y < height; y++) {
      for (let x = 0; x < width; x++, at++) {
        if (!open[at]) continue;
        let [count, r, g, b] = [0, 0, 0, 0];
        for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
          for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
            const other = ny * width + nx;
            if (open[other]) continue;
            r += rgb[other * 3]!; g += rgb[other * 3 + 1]!; b += rgb[other * 3 + 2]!; count++;
          }
        }
        if (count) ring.push([at, r / count, g / count, b / count]);
      }
    }
    if (!ring.length) return;
    for (const [at, r, g, b] of ring) {
      rgb[at * 3] = r; rgb[at * 3 + 1] = g; rgb[at * 3 + 2] = b;
      open[at] = 0;
    }
    left -= ring.length;
  }
}

/** Places whose whole surroundings are known, so that they can be copied from. */
function sources({ width, height, hole }: Level): { ok: Uint8Array; list: Int32Array } {
  const ok = new Uint8Array(width * height);
  const list: number[] = [];
  for (let y = REACH; y < height - REACH; y++) {
    next: for (let x = REACH; x < width - REACH; x++) {
      for (let dy = -REACH; dy <= REACH; dy++) for (let dx = -REACH; dx <= REACH; dx++) if (hole[(y + dy) * width + x + dx]) continue next;
      ok[y * width + x] = 1;
      list.push(y * width + x);
    }
  }
  return { ok, list: Int32Array.from(list) };
}

/** Fills the hole of the first and largest level. `null` when there is nothing to copy from. */
export function fillHole(rgba: Uint8ClampedArray, hole: Uint8Array, width: number, height: number): Filled | null {
  const rgb = new Float32Array(width * height * 3);
  for (let i = 0; i < width * height; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = rgba[i * 4 + c]!;
  const levels: Level[] = [{ width, height, rgb, hole }];
  while (Math.min(levels[0]!.width, levels[0]!.height) >= 40 && levels.length < 6) {
    const smaller = half(levels[0]!);
    if (!sources(smaller).list.length) break;
    levels.unshift(smaller);
  }
  if (!sources(levels[0]!).list.length) return null;
  guess(levels[0]!);

  const random = numbers(7);
  let before: { from: Int32Array; level: Level } | null = null;
  for (const [n, level] of levels.entries()) {
    const { ok, list } = sources(level);
    if (!list.length) break;
    const field = search(level, ok, list, before, n === levels.length - 1 ? 3 : 6, random);
    before = { from: field, level };
  }
  return before && before.level === levels.at(-1) ? { from: before.from } : null;
}

/** Finds the best piece for each place around the hole, and colors the hole with them, a few times over. */
function search(level: Level, ok: Uint8Array, list: Int32Array, before: { from: Int32Array; level: Level } | null, rounds: number, random: () => number): Int32Array {
  const { width, height, rgb, hole } = level;
  const from = Int32Array.from({ length: width * height }, (_, i) => i);
  /** Every place whose surroundings reach into the hole. */
  const places: number[] = [];
  const inside: number[] = [];
  for (let y = 0, at = 0; y < height; y++) {
    for (let x = 0; x < width; x++, at++) {
      if (hole[at]) inside.push(at);
      let near = false;
      for (let ny = Math.max(0, y - REACH); !near && ny <= Math.min(height - 1, y + REACH); ny++) {
        for (let nx = Math.max(0, x - REACH); nx <= Math.min(width - 1, x + REACH); nx++) if (hole[ny * width + nx]) { near = true; break; }
      }
      if (near) places.push(at);
    }
  }
  const isPlace = new Uint8Array(width * height);
  for (const at of places) isPlace[at] = 1;

  for (const at of places) {
    let start = list[Math.floor(random() * list.length)]!;
    if (before) {
      const [x, y] = [at % width, Math.floor(at / width)];
      const small = before.level;
      const [sx, sy] = [Math.min(small.width - 1, x >> 1), Math.min(small.height - 1, y >> 1)];
      const source = before.from[sy * small.width + sx]!;
      const [tx, ty] = [(source % small.width - sx) * 2 + x, (Math.floor(source / small.width) - sy) * 2 + y];
      if (tx >= 0 && ty >= 0 && tx < width && ty < height && ok[ty * width + tx]) start = ty * width + tx;
    }
    from[at] = start;
  }
  if (before) color(level, from, isPlace, inside);

  const cost = new Float32Array(width * height);
  /** How different two surroundings are. Stops as soon as it is worse than `limit`. */
  const compare = (at: number, source: number, limit: number): number => {
    const [x, y, sx, sy] = [at % width, Math.floor(at / width), source % width, Math.floor(source / width)];
    let total = 0;
    let count = 0;
    for (let dy = -REACH; dy <= REACH; dy++) {
      if (y + dy < 0 || y + dy >= height) continue;
      for (let dx = -REACH; dx <= REACH; dx++) {
        if (x + dx < 0 || x + dx >= width) continue;
        const one = (y + dy) * width + x + dx;
        const a = one * 3;
        const b = ((sy + dy) * width + sx + dx) * 3;
        const [r, g, bl] = [rgb[a]! - rgb[b]!, rgb[a + 1]! - rgb[b + 1]!, rgb[a + 2]! - rgb[b + 2]!];
        // What is known for sure counts more than what is only a guess so far.
        const weight = hole[one] ? 1 : 3;
        total += (r * r + g * g + bl * bl) * weight;
        count += weight;
      }
      if (total > limit * 49 * 3) return Infinity;
    }
    return total / count;
  };

  for (let round = 0; round < rounds; round++) {
    for (const at of places) cost[at] = compare(at, from[at]!, Infinity);
    for (let pass = 0; pass < 2; pass++) {
      const back = pass === 1;
      const step = back ? 1 : -1;
      for (let i = 0; i < places.length; i++) {
        const at = places[back ? places.length - 1 - i : i]!;
        const attempt = (sx: number, sy: number) => {
          if (sx < 0 || sy < 0 || sx >= width || sy >= height) return;
          const source = sy * width + sx;
          if (!ok[source] || source === from[at]) return;
          const next = compare(at, source, cost[at]!);
          if (next < cost[at]!) {
            cost[at] = next;
            from[at] = source;
          }
        };
        // A neighbor's piece, moved by one, often fits here too.
        for (const [other, dx, dy] of [[at + step, -step, 0], [at + step * width, 0, -step]] as const) {
          if (other < 0 || other >= from.length || !isPlace[other] || (dx && Math.floor(other / width) !== Math.floor(at / width))) continue;
          const source = from[other]!;
          attempt((source % width) + dx, Math.floor(source / width) + dy);
        }
        for (let far = Math.max(width, height); far >= 1; far /= 2) {
          const source = from[at]!;
          attempt(Math.round((source % width) + (random() * 2 - 1) * far), Math.round(Math.floor(source / width) + (random() * 2 - 1) * far));
        }
      }
    }
    color(level, from, isPlace, inside);
  }
  return from;
}

/** Each pixel of the hole becomes the middle of what all pieces that lie over it say. */
function color({ width, height, rgb }: Level, from: Int32Array, isPlace: Uint8Array, inside: readonly number[]): void {
  const next = new Float32Array(inside.length * 3);
  inside.forEach((at, i) => {
    const [x, y] = [at % width, Math.floor(at / width)];
    let [r, g, b, total] = [0, 0, 0, 0];
    for (let dy = -REACH; dy <= REACH; dy++) {
      for (let dx = -REACH; dx <= REACH; dx++) {
        const [px, py] = [x + dx, y + dy];
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        const place = py * width + px;
        if (!isPlace[place]) continue;
        const source = from[place]!;
        const [sx, sy] = [(source % width) - dx, Math.floor(source / width) - dy];
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        const weight = 1 / (1 + dx * dx + dy * dy);
        const pixel = (sy * width + sx) * 3;
        r += rgb[pixel]! * weight;
        g += rgb[pixel + 1]! * weight;
        b += rgb[pixel + 2]! * weight;
        total += weight;
      }
    }
    next.set([r / total, g / total, b / total], i * 3);
  });
  inside.forEach((at, i) => { for (let c = 0; c < 3; c++) rgb[at * 3 + c] = next[i * 3 + c]!; });
}

/** The part that is worked on, on a small copy of the picture: what the line covers, and as much again on every side. */
function around(line: Line, { width, height }: Size): Area {
  const [xs, ys] = [line.points.map(([x]) => x * width), line.points.map(([, y]) => y * height)];
  const half = (line.size * width) / 2;
  const [left, right, top, bottom] = [Math.min(...xs) - half, Math.max(...xs) + half, Math.min(...ys) - half, Math.max(...ys) + half];
  const room = Math.max(30, Math.max(width, height) * 0.05, Math.max(right - left, bottom - top) * 0.8);
  const x = Math.max(0, Math.floor(left - room));
  const y = Math.max(0, Math.floor(top - room));
  return { x, y, width: Math.min(width, Math.ceil(right + room)) - x, height: Math.min(height, Math.ceil(bottom + room)) - y };
}

/** Takes away what the line covers. */
export function eraseLine(image: Surface, line: Line): Surface {
  const { canvas, ctx } = image;
  // A preview is made on a copy of this size, so the saved picture finds the same pieces as the preview did.
  const small = scaledSize(canvas, scaleToSide(canvas, 1000));
  const near = around(line, small);
  if (near.width < 1 || near.height < 1) return image;
  const [toX, toY] = [canvas.width / small.width, canvas.height / small.height];
  const { width, height } = scaledSize(near, scaleToSide(near, WORK_SIDE));
  /** Pixels of the picture for each one that is worked on. */
  const [stepX, stepY] = [(near.width * toX) / width, (near.height * toY) / height];
  const area = { x: Math.round(near.x * toX), y: Math.round(near.y * toY), width: 0, height: 0 };
  area.width = Math.min(canvas.width - area.x, Math.round(near.width * toX));
  area.height = Math.min(canvas.height - area.y, Math.round(near.height * toY));
  const work = surface(width, height);
  work.ctx.imageSmoothingQuality = "high";
  work.ctx.drawImage(canvas, near.x * toX, near.y * toY, near.width * toX, near.height * toY, 0, 0, width, height);
  const seen = pixels(work).data;
  release(work);

  const cover = surface(area.width, area.height);
  cover.ctx.setTransform(1, 0, 0, 1, -area.x, -area.y);
  cover.ctx.strokeStyle = "#fff";
  drawLine(cover.ctx, line, canvas);
  const mask = pixels(cover).data;
  release(cover);

  const hole = new Uint8Array(width * height);
  for (let y = 0, at = 3; y < area.height; y++) {
    const row = Math.min(height - 1, Math.floor(y / stepY)) * width;
    for (let x = 0; x < area.width; x++, at += 4) if (mask[at]) hole[row + Math.min(width - 1, Math.floor(x / stepX))] = 1;
  }
  const filled = fillHole(seen, hole, width, height);
  if (!filled) return image;

  const whole = ctx.getImageData(area.x, area.y, area.width, area.height);
  const { data } = whole;
  const before = data.slice();
  const { from } = filled;
  for (let y = 0, at = 0; y < area.height; y++) {
    // Between four places of the small copy, each with a piece of its own.
    const wy = Math.min(height - 1, Math.max(0, (y + 0.5) / stepY - 0.5));
    const [top, partY] = [Math.floor(wy), wy - Math.floor(wy)];
    for (let x = 0; x < area.width; x++, at += 4) {
      const strength = mask[at + 3]! / 255;
      if (!strength) continue;
      const wx = Math.min(width - 1, Math.max(0, (x + 0.5) / stepX - 0.5));
      const [left, partX] = [Math.floor(wx), wx - Math.floor(wx)];
      let [r, g, b, a, total] = [0, 0, 0, 0, 0];
      for (let corner = 0; corner < 4; corner++) {
        const px = Math.min(width - 1, left + (corner & 1));
        const py = Math.min(height - 1, top + (corner >> 1));
        const weight = (corner & 1 ? partX : 1 - partX) * (corner >> 1 ? partY : 1 - partY);
        if (weight < 0.001) continue;
        const source = from[py * width + px]!;
        const sx = Math.round(x + ((source % width) - px) * stepX);
        const sy = Math.round(y + (Math.floor(source / width) - py) * stepY);
        if (sx < 0 || sy < 0 || sx >= area.width || sy >= area.height) continue;
        const pixel = (sy * area.width + sx) * 4;
        if (mask[pixel + 3]) continue;
        r += before[pixel]! * weight;
        g += before[pixel + 1]! * weight;
        b += before[pixel + 2]! * weight;
        a += before[pixel + 3]! * weight;
        total += weight;
      }
      if (!total) continue;
      data[at] = before[at]! + (r / total - before[at]!) * strength;
      data[at + 1] = before[at + 1]! + (g / total - before[at + 1]!) * strength;
      data[at + 2] = before[at + 2]! + (b / total - before[at + 2]!) * strength;
      data[at + 3] = before[at + 3]! + (a / total - before[at + 3]!) * strength;
    }
  }
  ctx.putImageData(whole, area.x, area.y);
  return image;
}
