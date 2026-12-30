import { isConvex, scaledSize, scaleToSide, type Quad, type Spot } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { pixels, release, surface, type Surface } from "./canvas";

/** A straight line: all points where x · cos + y · sin is the same. */
interface Line {
  angle: number;
  distance: number;
  votes: number;
}

const SIDE = 320;
const ANGLES = 180;

/**
 * Finds a sheet of paper in a photo: the four long straight edges that go best together. `null` when nothing looks like one.
 * The way: how much the light changes at each point, lines that many such points agree on, then the best pair of pairs.
 */
export function findSheet(source: Surface): Quad | null {
  const { width, height } = scaledSize(source.canvas, scaleToSide(source.canvas, SIDE));
  const small = surface(width, height);
  small.ctx.imageSmoothingQuality = "high";
  small.ctx.drawImage(source.canvas, 0, 0, width, height);
  const image = pixels(small);
  release(small);
  return findSheetIn(image);
}

export function findSheetIn(image: { data: Uint8ClampedArray; width: number; height: number }): Quad | null {
  const { width, height } = image;
  const { strength, direction } = edges(image);
  const lines = longLines(strength, direction, width, height);
  let best: { quad: Quad; score: number } | null = null;
  const pairs = facing(lines, Math.min(width, height));
  for (const [i, one] of pairs.entries()) {
    for (const two of pairs.slice(i + 1)) {
      if (turnBetween(one[0].angle, two[0].angle) < 50) continue;
      const quad = inOrder([cross(one[0], two[0]), cross(one[0], two[1]), cross(one[1], two[1]), cross(one[1], two[0])]);
      if (!quad) continue;
      const parts = quad.map(({ x, y }) => ({ x: x / width, y: y / height })) as Quad;
      if (parts.some(({ x, y }) => x < -0.03 || y < -0.03 || x > 1.03 || y > 1.03) || !isConvex(parts)) continue;
      const area = areaOf(parts);
      if (area < 0.12) continue;
      const sides = quad.map((spot, side) => support(strength, width, height, spot, quad[(side + 1) % 4]!));
      // One side can be hard to see, but not two.
      const [weakest, second] = [...sides].sort((a, b) => a - b) as [number, number];
      if (second < 0.45 || weakest < 0.2) continue;
      const score = sides.reduce((a, b) => a + b, 0) / 4 + weakest * 0.3 + area * 0.35;
      if (!best || score > best.score) best = { quad: parts.map(({ x, y }) => ({ x: clamp(x, 0, 1), y: clamp(y, 0, 1) })) as Quad, score };
    }
  }
  if (!best) return null;
  const exact = refined(strength, width, height, best.quad.map(({ x, y }) => ({ x: x * width, y: y * height })) as Quad);
  return exact.map(({ x, y }) => ({ x: clamp(x / width, 0, 1), y: clamp(y / height, 0, 1) })) as Quad;
}

/** How much the picture changes at each point, from 0 to about 1, and which way. */
function edges({ data, width, height }: { data: Uint8ClampedArray; width: number; height: number }) {
  // The strongest of the three colors, since white paper on a light table may differ in one of them only.
  const channels = [0, 1, 2].map((channel) => {
    const plain = Float32Array.from({ length: width * height }, (_, i) => data[i * 4 + channel]!);
    return blur(blur(plain, width, height), width, height);
  });
  const strength = new Float32Array(width * height);
  const direction = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x;
      for (const light of channels) {
        const [nw, n, ne] = [light[at - width - 1]!, light[at - width]!, light[at - width + 1]!];
        const [sw, s, se] = [light[at + width - 1]!, light[at + width]!, light[at + width + 1]!];
        const dx = ne + 2 * light[at + 1]! + se - nw - 2 * light[at - 1]! - sw;
        const dy = sw + 2 * s + se - nw - 2 * n - ne;
        const much = Math.hypot(dx, dy);
        if (much <= strength[at]!) continue;
        strength[at] = much;
        direction[at] = Math.atan2(dy, dx);
      }
    }
  }
  // Measured against the strong edges of this picture. Pale ones count too, so that paper on a light table is found.
  const sorted = strength.slice().sort();
  const strong = clamp(sorted[Math.floor(sorted.length * 0.97)]!, 24, 90);
  for (let i = 0; i < strength.length; i++) strength[i] = Math.min(1, strength[i]! / strong);
  return { strength, direction };
}

function blur(light: Float32Array, width: number, height: number): Float32Array {
  const out = new Float32Array(light);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x;
      out[at] = (light[at]! * 4 + 2 * (light[at - 1]! + light[at + 1]! + light[at - width]! + light[at + width]!)
        + light[at - width - 1]! + light[at - width + 1]! + light[at + width - 1]! + light[at + width + 1]!) / 16;
    }
  }
  return out;
}

/** Every point votes for the lines through it that lie across the change of light. */
function longLines(strength: Float32Array, direction: Float32Array, width: number, height: number): Line[] {
  const reach = Math.ceil(Math.hypot(width, height));
  const votes = new Float32Array(ANGLES * reach * 2);
  const [cos, sin] = [Math.cos, Math.sin].map((f) => Array.from({ length: ANGLES }, (_, i) => f((i * Math.PI) / ANGLES))) as [number[], number[]];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const much = strength[y * width + x]!;
      if (much < 0.25) continue;
      const own = Math.round((direction[y * width + x]! / Math.PI) * ANGLES);
      for (let turn = -4; turn <= 4; turn++) {
        const angle = (((own + turn) % ANGLES) + ANGLES) % ANGLES;
        votes[angle * reach * 2 + Math.round(x * cos[angle]! + y * sin[angle]!) + reach]! += much;
      }
    }
  }
  const lines: Line[] = [];
  const enough = Math.min(width, height) * 0.2;
  while (lines.length < 24) {
    let at = 0;
    for (let i = 1; i < votes.length; i++) if (votes[i]! > votes[at]!) at = i;
    if (votes[at]! < enough) break;
    const [angle, distance] = [Math.floor(at / (reach * 2)), (at % (reach * 2)) - reach];
    lines.push({ angle, distance, votes: votes[at]! });
    // What is left around it is the same line once more.
    for (let turn = -6; turn <= 6; turn++) {
      const flipped = angle + turn < 0 || angle + turn >= ANGLES;
      const row = (angle + turn + ANGLES) % ANGLES;
      const middle = (flipped ? -distance : distance) + reach;
      votes.fill(0, row * reach * 2 + Math.max(0, middle - 5), row * reach * 2 + Math.min(reach * 2, middle + 6));
    }
  }
  return lines;
}

const turnBetween = (a: number, b: number) => {
  const turn = Math.abs(a - b) % ANGLES;
  return Math.min(turn, ANGLES - turn);
};

/** Lines that could be opposite sides: they run about the same way, with room between them. */
function facing(lines: Line[], side: number): [Line, Line][] {
  return lines.flatMap((one, i) => lines.slice(i + 1).flatMap((two): [Line, Line][] => {
    if (turnBetween(one.angle, two.angle) > 30) return [];
    // The same line can be written with its angle turned by half and its distance turned around.
    const other = Math.abs(one.angle - two.angle) > ANGLES / 2 ? -two.distance : two.distance;
    return Math.abs(one.distance - other) < side * 0.2 ? [] : [[one, two]];
  }));
}

function cross(one: Line, two: Line): Spot {
  const [a, b] = [one, two].map(({ angle }) => (angle * Math.PI) / ANGLES) as [number, number];
  const bottom = Math.sin(b - a);
  return {
    x: (one.distance * Math.sin(b) - two.distance * Math.sin(a)) / bottom,
    y: (two.distance * Math.cos(a) - one.distance * Math.cos(b)) / bottom,
  };
}

/** Clockwise as seen, and beginning at the top left. */
function inOrder(spots: Spot[]): Quad | null {
  if (spots.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y))) return null;
  const [midX, midY] = [spots.reduce((sum, { x }) => sum + x, 0) / 4, spots.reduce((sum, { y }) => sum + y, 0) / 4];
  const round = [...spots].sort((a, b) => Math.atan2(a.y - midY, a.x - midX) - Math.atan2(b.y - midY, b.x - midX));
  const first = round.reduce((best, { x, y }, i) => (x + y < round[best]!.x + round[best]!.y ? i : best), 0);
  return [...round.slice(first), ...round.slice(0, first)] as Quad;
}

const areaOf = (quad: Quad) => Math.abs(quad.reduce((sum, { x, y }, i) => sum + x * quad[(i + 1) % 4]!.y - quad[(i + 1) % 4]!.x * y, 0)) / 2;

/** How far the edge of the paper may be from the line that was found, in points of the small picture. */
const NEAR = 5;
/** The corners go this much inwards, so that nothing of the table comes along. */
const INWARDS = 0.6;

/** The lines found by voting are only right to about a degree. This lays each side exactly along its edge. */
function refined(strength: Float32Array, width: number, height: number, quad: Quad): Quad {
  const sides = quad.map((from, i): [Spot, Spot] => {
    const to = quad[(i + 1) % 4]!;
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    // Clockwise, so this points into the sheet.
    const [inX, inY] = [-(to.y - from.y) / length, (to.x - from.x) / length];
    // Where along the side, and how far inwards the edge is there.
    const seen: { along: number; aside: number; weight: number }[] = [];
    for (let along = length * 0.06; along < length * 0.94; along++) {
      let [sum, weight] = [0, 0];
      for (let aside = -NEAR; aside <= NEAR; aside++) {
        const [x, y] = [Math.round(from.x + ((to.x - from.x) * along) / length + inX * aside), Math.round(from.y + ((to.y - from.y) * along) / length + inY * aside)];
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const much = strength[y * width + x]! ** 4;
        sum += much * aside;
        weight += much;
      }
      if (weight > 0.05) seen.push({ along, aside: sum / weight, weight: 1 });
    }
    let line = { start: 0, slope: 0 };
    // Points that lie far from the line, such as those on a shadow or on writing, count less each time.
    for (let round = 0; round < 6 && seen.length > 8; round++) {
      let [w, a, b, aa, ab] = [0, 0, 0, 0, 0];
      for (const { along, aside, weight } of seen) {
        w += weight; a += weight * along; b += weight * aside; aa += weight * along * along; ab += weight * along * aside;
      }
      const slope = (w * ab - a * b) / (w * aa - a * a || 1);
      line = { slope, start: (b - slope * a) / w };
      for (const point of seen) point.weight = 1 / (1 + (point.aside - line.start - line.slope * point.along) ** 2 * 4);
    }
    const at = (along: number): Spot => {
      const aside = line.start + line.slope * along + INWARDS;
      return { x: from.x + ((to.x - from.x) * along) / length + inX * aside, y: from.y + ((to.y - from.y) * along) / length + inY * aside };
    };
    return [at(0), at(length)];
  });
  return sides.map((side, i) => meeting(sides[(i + 3) % 4]!, side)) as Quad;
}

function meeting([a, b]: [Spot, Spot], [c, d]: [Spot, Spot]): Spot {
  const bottom = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);
  const [one, two] = [a.x * b.y - a.y * b.x, c.x * d.y - c.y * d.x];
  return { x: (one * (c.x - d.x) - (a.x - b.x) * two) / bottom, y: (one * (c.y - d.y) - (a.y - b.y) * two) / bottom };
}

/** How much of a side really has an edge under it. */
function support(strength: Float32Array, width: number, height: number, from: Spot, to: Spot): number {
  const steps = Math.max(8, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 2));
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const [acrossX, acrossY] = [-(to.y - from.y) / length, (to.x - from.x) / length];
  let seen = 0;
  for (let i = 1; i < steps; i++) {
    const [x, y] = [from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps];
    let much = 0;
    for (let aside = -2; aside <= 2; aside++) {
      const [px, py] = [Math.round(x + acrossX * aside), Math.round(y + acrossY * aside)];
      if (px >= 0 && py >= 0 && px < width && py < height) much = Math.max(much, strength[py * width + px]!);
    }
    seen += Math.min(1, much * 2);
  }
  return seen / (steps - 1);
}
