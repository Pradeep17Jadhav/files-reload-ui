import { expect, test } from "vitest";
import { colorMatrix, type Adjustments } from "../../src/engines/image/adjust";
import { findSheetIn } from "../../src/engines/image/corners";
import { sheetSize } from "../../src/engines/image/paper";
import { wrap } from "../../src/engines/image/textBoxes";
import { FULL, isConvex, quadOf, type Quad } from "../../src/lib/geometry";

/** The same numbers each time, so that a failure can be looked at again. */
function random(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

/** A sheet with lines of writing, on a table with some grain and a shadow. */
function photo(quad: Quad, table: number[], paper: number[], seed = 1) {
  const [width, height] = [300, 400];
  const data = new Uint8ClampedArray(width * height * 4);
  const next = random(seed);
  const inside = (x: number, y: number) => quad.every((a, i) => {
    const b = quad[(i + 1) % 4]!;
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) > 0;
  });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [u, v] = [x / width, y / height];
      const sheet = inside(u, v);
      const writing = sheet && y % 14 < 3 && x % 9 < 6 && inside(u - 0.06, v) && inside(u + 0.06, v) && inside(u, v - 0.05) && inside(u, v + 0.05);
      const color = writing ? [60, 60, 70] : sheet ? paper : table;
      const light = 0.75 + 0.25 * u + (next() - 0.5) * 0.08;
      color.forEach((value, i) => { data[(y * width + x) * 4 + i] = value * light; });
      data[(y * width + x) * 4 + 3] = 255;
    }
  }
  return { data, width, height };
}
const SHEETS: Quad[] = [
  [{ x: 0.15, y: 0.1 }, { x: 0.85, y: 0.14 }, { x: 0.9, y: 0.9 }, { x: 0.08, y: 0.86 }],
  [{ x: 0.25, y: 0.2 }, { x: 0.75, y: 0.12 }, { x: 0.82, y: 0.8 }, { x: 0.3, y: 0.88 }],
  [{ x: 0.05, y: 0.3 }, { x: 0.93, y: 0.26 }, { x: 0.97, y: 0.75 }, { x: 0.03, y: 0.72 }],
];

test("a sheet of paper is found, on a dark, a wooden and a light table", () => {
  for (const [i, sheet] of SHEETS.entries()) {
    for (const table of [[60, 50, 45], [150, 105, 70], [205, 200, 190]]) {
      const found = findSheetIn(photo(sheet, table, [245, 244, 240], i + 1));
      expect(found, `sheet ${i} on ${table}`).not.toBeNull();
      found!.forEach(({ x, y }, corner) => {
        expect(Math.abs(x - sheet[corner]!.x), `sheet ${i} on ${table}, corner ${corner}`).toBeLessThan(0.025);
        expect(Math.abs(y - sheet[corner]!.y), `sheet ${i} on ${table}, corner ${corner}`).toBeLessThan(0.025);
      });
    }
  }
});

test("no sheet is made up where there is none", () => {
  const next = random(7);
  const noise = { data: Uint8ClampedArray.from({ length: 200 * 200 * 4 }, () => 90 + next() * 60), width: 200, height: 200 };
  expect(findSheetIn(noise)).toBeNull();
  expect(findSheetIn({ data: new Uint8ClampedArray(200 * 200 * 4).fill(200), width: 200, height: 200 })).toBeNull();
});

test("corners go round without a dent", () => {
  expect(isConvex(quadOf(FULL))).toBe(true);
  const [a, b, c, d] = quadOf(FULL);
  expect(isConvex([a, c, b, d])).toBe(false);
  expect(isConvex([a, b, { x: 0.2, y: 0.2 }, d])).toBe(false);
  expect(sheetSize([{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }, { x: 0, y: 40 }])).toEqual({ width: 30, height: 40 });
});

const PLAIN: Adjustments = { brightness: 0, contrast: 0, saturation: 0, warmth: 0, sharpness: 0, filter: "none", strength: 100 };
const colored = (matrix: readonly number[], color: number[]) => [0, 1, 2].map((row) => color.reduce((sum, value, i) => sum + value * matrix[row * 4 + i]!, matrix[row * 4 + 3]!));

test("light and color", () => {
  const color = [200, 100, 50];
  colored(colorMatrix(PLAIN), color).forEach((value, i) => expect(value).toBeCloseTo(color[i]!));
  const gray = colored(colorMatrix({ ...PLAIN, filter: "mono" }), color);
  expect(gray[0]).toBeCloseTo(gray[1]!);
  expect(gray[1]).toBeCloseTo(gray[2]!);
  colored(colorMatrix({ ...PLAIN, filter: "mono", strength: 0 }), color).forEach((value, i) => expect(value).toBeCloseTo(color[i]!));
  expect(colored(colorMatrix({ ...PLAIN, brightness: 50 }), color)[1]).toBeGreaterThan(100);
  const strong = colored(colorMatrix({ ...PLAIN, contrast: 50 }), color);
  expect(strong[0]).toBeGreaterThan(200);
  expect(strong[2]).toBeLessThan(50);
});

test("text breaks between words, and inside a word that is too long", () => {
  const upTo = (count: number) => (line: string) => line.length <= count;
  expect(wrap("one two three", upTo(7))).toEqual(["one two", "three"]);
  expect(wrap("a\nb", upTo(7))).toEqual(["a", "b"]);
  expect(wrap("abcdefghij", upTo(4))).toEqual(["abcd", "efgh", "ij"]);
});
