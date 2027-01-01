import { expect, test } from "vitest";
import { autoSliders } from "../../src/engines/image/adjust";
import { fillHole } from "../../src/engines/image/erase";
import { PLAIN_SLIDERS } from "../../src/engines/image/look";
import { boxOps, framed, NO_FRAME, sizeAfter } from "../../src/engines/image/size";
import { collage, containPlace, coverPart, fillZoom, fitCanvas, frameOrder, frameOver, joinPictures, layoutsFor, MIDDLE, placeIn, MOST_CELLS, pixelsIn, zoomView } from "../../src/lib/arrange";
import { dragHandle, FULL, turnArea } from "../../src/lib/geometry";
import { mainColors, writeColor } from "../../src/lib/palette";
import { sheetGrid, sheetPlan } from "../../src/lib/sheets";
import { bySize, sizeNamed } from "../../src/lib/sizes";

const JOIN = { direction: "down", match: true, align: "center", gap: 0, edge: false, radius: 0 } as const;

test("every layout of a collage fills the whole, and no two places overlap", () => {
  for (let count = 1; count <= MOST_CELLS; count++) {
    const layouts = layoutsFor(count);
    for (const cells of layouts) {
      expect(cells).toHaveLength(count);
      expect(cells.reduce((all, { width, height }) => all + width * height, 0)).toBeCloseTo(1, 6);
      cells.forEach((a, i) => cells.slice(i + 1).forEach((b) => {
        const wide = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const high = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        expect(wide > 1e-6 && high > 1e-6).toBe(false);
      }));
    }
    expect(new Set(layouts.map((cells) => JSON.stringify(cells))).size).toBe(layouts.length);
  }
});

test("a collage has the same room everywhere, and never pulls a picture out of shape", () => {
  const sizes = [{ width: 300, height: 100 }, { width: 100, height: 300 }];
  const { items } = collage(sizes, [MIDDLE, { x: 0.9, y: 0.9, zoom: 2 }], layoutsFor(2)[0]!, { width: 1000, height: 1000 }, 2, 0);
  for (const { at, from, source } of items) {
    expect((from.width * sizes[source]!.width) / (from.height * sizes[source]!.height)).toBeCloseTo(at.width / at.height, 6);
    expect(from.x + from.width).toBeLessThanOrEqual(1 + 1e-9);
    expect(Math.min(at.x, at.y)).toBeGreaterThanOrEqual(20 - 1e-9);
    expect(Math.max(at.x + at.width, at.y + at.height)).toBeLessThanOrEqual(980 + 1e-9);
  }
  expect(coverPart({ width: 200, height: 100 }, { width: 100, height: 100 })).toEqual({ x: 0.25, y: 0, width: 0.5, height: 1 });
  expect(containPlace({ width: 200, height: 100 }, { width: 100, height: 100 })).toEqual({ x: 0, y: 25, width: 100, height: 50 });
});

test("pictures are joined in both directions", () => {
  const sizes = [{ width: 400, height: 300 }, { width: 200, height: 100 }];
  expect(joinPictures(sizes, JOIN)).toMatchObject({ width: 400, height: 500 });
  expect(joinPictures(sizes, { ...JOIN, match: false, align: "end" })).toMatchObject({ width: 400, height: 400, items: [{ at: { x: 0 } }, { at: { x: 200, y: 300 } }] });
  expect(joinPictures(sizes, { ...JOIN, direction: "across" })).toMatchObject({ width: 1000, height: 300 });
  expect(joinPictures(sizes, { ...JOIN, gap: 10, edge: true })).toMatchObject({ width: 480, height: 620 });
  const huge = fitCanvas(joinPictures(Array.from({ length: 10 }, () => ({ width: 8000, height: 6000 })), JOIN));
  expect(huge.height).toBeLessThanOrEqual(16_000);
  expect(huge.width * huge.height).toBeLessThanOrEqual(80_100_000);
});

test("frames of an animation, forward and back", () => {
  expect(frameOrder(4, false)).toEqual([0, 1, 2, 3]);
  expect(frameOrder(4, true)).toEqual([0, 1, 2, 3, 2, 1]);
  expect(frameOrder(2, true)).toEqual([0, 1]);
});

test("sizes that a picture gets", () => {
  const size = { width: 400, height: 300 };
  const box = { width: 128, height: 128 };
  for (const fit of ["cover", "pad", "exact"] as const) expect(sizeAfter(size, boxOps(size, box, fit)), fit).toEqual(box);
  expect(sizeAfter(size, boxOps(size, box, "inside"))).toEqual({ width: 128, height: 96 });
  expect(framed({ ...NO_FRAME, ratio: 1 }, size)).toEqual({ size: { width: 400, height: 400 }, x: 0, y: 50 });
  expect(framed({ ...NO_FRAME, margin: 0.1, foot: 0.2 }, size)).toEqual({ size: { width: 460, height: 420 }, x: 30, y: 30 });
  expect(["512x512", "16x16", "128x64"].sort(bySize)).toEqual(["16x16", "128x64", "512x512"]);
  expect(sizeNamed("128x64")).toEqual({ width: 128, height: 64 });
});

test("a side handle moves one side, and a turn takes the area along", () => {
  expect(dragHandle(FULL, "e", 0.5, 0.9, null)).toEqual({ x: 0, y: 0, width: 0.5, height: 1 });
  const area = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };
  const around = [1, 2, 3, 4].reduce(turnArea, area);
  for (const side of ["x", "y", "width", "height"] as const) expect(around[side]).toBeCloseTo(area[side], 9);
});

test("pages on sheets, one after the other, as a booklet and repeated", () => {
  expect(sheetPlan(5, 2, "normal")).toEqual([[0, 1], [2, 3], [4, null]]);
  expect(sheetPlan(2, 4, "repeat")).toEqual([[0, 0, 0, 0], [1, 1, 1, 1]]);
  expect(sheetPlan(8, 2, "booklet")).toEqual([[7, 0], [1, 6], [5, 2], [3, 4]]);
  expect(sheetPlan(5, 2, "booklet")).toEqual([[null, 0], [1, null], [null, 2], [3, 4]]);
  const paper = { width: 600, height: 840 };
  expect(sheetGrid(paper, paper, { count: 2, margin: 0, gap: 0 })).toMatchObject({ columns: 2, rows: 1, sheet: { width: 840, height: 600 } });
  expect(sheetGrid(paper, paper, { count: 4, margin: 0, gap: 0 })).toMatchObject({ columns: 2, rows: 2, sheet: paper });
});

/** A picture out of a color for each pixel. */
const paint = (width: number, height: number, color: (x: number, y: number) => readonly number[]) =>
  Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => (i % 4 === 3 ? 255 : color((i >> 2) % width, Math.floor((i >> 2) / width))[i % 4]!));

test("the main colors of a picture, as they are written", () => {
  const data = paint(30, 10, (x) => (x < 15 ? [200, 30, 30] : x < 25 ? [20, 60, 200] : [255, 255, 255]));
  expect(mainColors(data, 3)).toEqual([[200, 30, 30], [20, 60, 200], [255, 255, 255]]);
  expect(mainColors(new Uint8ClampedArray(40), 3)).toEqual([]);
  expect((["hex", "rgb", "hsl"] as const).map((format) => writeColor([255, 0, 0], format))).toEqual(["#ff0000", "rgb(255, 0, 0)", "hsl(0, 100%, 50%)"]);
});

test("a hole is filled with what lies around it", () => {
  const [width, height] = [90, 70];
  const striped = (_: number, y: number) => (Math.floor(y / 5) % 2 ? [200, 180, 40] : [40, 80, 160]);
  const inHole = (x: number, y: number) => x > 35 && x < 52 && y > 25 && y < 42;
  const rgba = paint(width, height, (x, y) => (inHole(x, y) ? [255, 0, 255] : striped(x, y)));
  const hole = Uint8Array.from({ length: width * height }, (_, i) => Number(inHole(i % width, Math.floor(i / width))));
  const filled = fillHole(rgba, hole, width, height)!;
  expect(filled).not.toBeNull();
  let [off, count] = [0, 0];
  hole.forEach((isHole, i) => {
    if (!isHole) return;
    const right = striped(0, Math.floor(i / width));
    for (let c = 0; c < 3; c++) off += Math.abs(rgba[filled.from[i]! * 4 + c]! - right[c]!);
    count += 3;
  });
  expect(off / count).toBeLessThan(25);
  expect(fillHole(rgba, new Uint8Array(width * height).fill(1), width, height)).toBeNull();
});

test("automatic light helps dull photos, and leaves good ones mostly alone", () => {
  const dull = autoSliders({ data: paint(64, 64, (x, y) => { const v = 60 + ((x + y) % 60); return [v, v, v + 6]; }) });
  expect(dull.whites).toBeGreaterThan(30);
  expect(dull.blacks).toBeLessThan(-20);
  const good = autoSliders({ data: paint(64, 64, (x) => { const v = x * 4; return [v, v, v]; }) });
  for (const name of ["whites", "blacks", "brightness", "shadows", "highlights", "warmth", "tint"] as const) expect(Math.abs(good[name]), name).toBeLessThanOrEqual(8);
  // Green grass is not a mistake of the camera.
  const grass = autoSliders({ data: paint(64, 64, (x, y) => [20 + x, 90 + ((x + y) % 100), 20]) });
  expect([grass.warmth, grass.tint]).toEqual([0, 0]);
  expect(autoSliders({ data: paint(8, 8, () => [90, 90, 90]) })).toEqual(PLAIN_SLIDERS);
});

test("a picture is zoomed and moved in a frame of another shape", () => {
  const size = { width: 400, height: 300 };
  // All of it, with room above and below, then as close as it takes to fill the frame.
  expect(pixelsIn(size, 1, MIDDLE)).toEqual({ x: 0, y: 0, width: 400, height: 300 });
  const fill = { ...MIDDLE, zoom: fillZoom(size, 1) };
  expect(pixelsIn(size, 1, fill)).toEqual({ x: 50, y: 0, width: 300, height: 300 });
  // It never leaves the frame.
  expect(pixelsIn(size, 1, { ...fill, x: 5 })).toEqual({ x: 100, y: 0, width: 300, height: 300 });
  // The spot under the pointer stays there.
  const at = { x: 0.25, y: 0.6 };
  const [before, after] = [frameOver(size, 1, fill), frameOver(size, 1, zoomView(size, 1, fill, 3, at))];
  expect(after.x + after.width * at.x).toBeCloseTo(before.x + before.width * at.x);
  expect(after.y + after.height * at.y).toBeCloseTo(before.y + before.height * at.y);
});

test("a picture that fills its frame leaves no line at a side", () => {
  for (const ratio of [1, 4 / 5, 16 / 9, 9 / 16, 3 / 2, 2 / 3]) {
    for (const size of [{ width: 401, height: 299 }, { width: 333, height: 1000 }, { width: 97, height: 61 }, { width: 1919, height: 1081 }]) {
      for (const more of [1, 1.013, 1.37, 3.3]) {
        const seen = pixelsIn(size, ratio, { x: 0.3, y: 0.8, zoom: fillZoom(size, ratio) * more });
        expect(Math.min(seen.x, seen.y)).toBeGreaterThanOrEqual(0);
        expect(seen.x + seen.width).toBeLessThanOrEqual(size.width);
        expect(seen.y + seen.height).toBeLessThanOrEqual(size.height);
        expect(framed({ ...NO_FRAME, ratio }, seen).size).toEqual({ width: seen.width, height: seen.height });
      }
    }
  }
});

test("a picture that is further away than its place shows all of itself", () => {
  const box = { x: 100, y: 0, width: 200, height: 200 };
  expect(placeIn({ width: 400, height: 200 }, box, MIDDLE)).toEqual({ at: box, from: { x: 0.25, y: 0, width: 0.5, height: 1 } });
  expect(placeIn({ width: 400, height: 200 }, box, { ...MIDDLE, zoom: 0.5 })).toEqual({ at: { x: 100, y: 50, width: 200, height: 100 }, from: { x: 0, y: 0, width: 1, height: 1 } });
});
