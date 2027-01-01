import { readFileSync } from "node:fs";
import { colorSchemeScript } from "uireload/color-scheme-script";
import { describe, expect, test } from "vitest";
import { anchorPoint, areaBetween, CORNERS, dragCorner, fitRatio, FULL, growArea, moveArea, scaleArea, scaleToSide, turnedPoint, wholeTurn } from "../../src/lib/geometry";
import { encodeBmp, packIco } from "../../src/engines/image/encode";
import { p3ToSrgb } from "../../src/engines/image/heic";
import { addExif, hasMetadata, readExif, readOrientation, readSize, stripMetadata, uprightExif } from "../../src/engines/image/metadata";
import { sniff } from "../../src/lib/fileType";
import { formatBytes, percentChange } from "../../src/lib/format";
import { outName, pageSuffix, uniqueNames } from "../../src/lib/names";
import { chunkPages, formatPages, parseAnyPages, parsePages, parseRanges } from "../../src/lib/pageRanges";
import { enoughOf, nextLevel } from "../../src/lib/zoom";
import { keyOf } from "../../src/lib/keyOf";
import { countTo, moveItem, moveItems, placeItems } from "../../src/lib/lists";
import { makeWorkFile, originOf, pictureKey, workKey } from "../../src/lib/workFiles";
import { arrowStep, isMainPress } from "../../src/components/pointer";
import { noteOnFirst, pdfNamed } from "../../src/components/workspace/entries";

const bytes = (...parts: (string | number)[]) =>
  Uint8Array.from(parts.flatMap((part) => (typeof part === "number" ? [part] : [...part].map((c) => c.charCodeAt(0)))));

test("the color scheme script is the one from UIReload", () => {
  expect(readFileSync("public/scheme.js", "utf8").trim()).toBe(colorSchemeScript().trim());
});

test("page ranges", () => {
  expect(parseRanges("1-3, 5", 9)).toEqual([[0, 1, 2], [4]]);
  expect(parseRanges("7-", 9)).toEqual([[6, 7, 8]]);
  expect(parseRanges("-2", 9)).toEqual([[0, 1]]);
  expect(parseRanges("3-1", 9)).toEqual([[2, 1, 0]]);
  for (const wrong of ["", "0", "10", "1-10", "a", "1--2", "-", "1.5"]) expect(parseRanges(wrong, 9), wrong).toBeNull();
  expect(parsePages("5, 1-3, 2", 9)).toEqual([0, 1, 2, 4]);
  expect(formatPages([4, 0, 2, 1, 2])).toBe("1-3, 5");
  expect(chunkPages(5, 2)).toEqual([[0, 1], [2, 3], [4]]);
});

test("names", () => {
  expect(outName("photo.final.jpg", "resized", "webp")).toBe("photo.final-resized.webp");
  expect(outName(".hidden", "", "png")).toBe(".hidden.png");
  expect(outName("फ़ोटो 📷.jpg", "a", "png")).toBe("फ़ोटो 📷-a.png");
  expect([pageSuffix(6, 120), pageSuffix(0, 9)]).toEqual(["page-007", "page-1"]);
  expect(uniqueNames(["a.jpg", "A.jpg", "a (2).jpg", "a.jpg"])).toEqual(["a.jpg", "A (2).jpg", "a (2) (2).jpg", "a (3).jpg"]);
});

test("a page of a picture has its own state, and its width changes only the picture", () => {
  const work = makeWorkFile("scan.tiff", new Blob(["abc"]), "tiff");
  const [second, wide] = [{ ...work, page: 1 }, { ...work, svgWidth: 500 }];
  expect(pictureKey(second)).not.toBe(pictureKey(work));
  expect(pictureKey(wide)).toBe(pictureKey(work));
  expect(new Set([work, second, wide].map(workKey)).size).toBe(3);
  const origin = originOf(work);
  expect(originOf({ ...work, origin })).toBe(origin);
});

test("notes about all files stand beside the first", () => {
  const files = ["a.pdf", "b.pdf"].map((name) => pdfNamed(name.slice(0, 1), new Blob()));
  expect(files.map(({ name }) => name)).toEqual(["a.pdf", "b.pdf"]);
  expect(noteOnFirst(files, ["check"]).map(({ notes }) => notes?.length ?? 0)).toEqual([1, 0]);
});

test("pointer and arrow keys", () => {
  expect(isMainPress({ button: 0, isPrimary: true })).toBe(true);
  expect(isMainPress({ button: 2, isPrimary: true })).toBe(false);
  expect(isMainPress({ button: 0, isPrimary: false })).toBe(false);
  let stopped = 0;
  const press = (key: string) => arrowStep({ key, preventDefault: () => { stopped++; } }, 0.1);
  expect(press("ArrowUp")).toEqual([0, -0.1]);
  expect(press("ArrowRight")).toEqual([0.1, 0]);
  expect(press("Enter")).toBeNull();
  expect(stopped).toBe(2);
});

test("sizes", () => {
  expect([999, 1000, 9_960, 818_461, 999_600, 2_110_574].map(formatBytes)).toEqual(["999 B", "1.0 KB", "10.0 KB", "818 KB", "1.0 MB", "2.1 MB"]);
  expect(percentChange(100, 40)).toBe(-60);
  expect(percentChange(0, 40)).toBe(0);
});

test("file types come from the first bytes", () => {
  expect(sniff(bytes("%PDF-1.7"))).toBe("pdf");
  expect(sniff(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpg");
  expect(sniff(bytes(0x89, "PNG\r\n", 0x1a, "\n"))).toBe("png");
  expect(sniff(bytes("RIFF", 0, 0, 0, 0, "WEBPVP8 "))).toBe("webp");
  expect(sniff(bytes(0, 0, 0, 24, "ftypavif", 0, 0, 0, 0, "mif1"))).toBe("avif");
  expect(sniff(bytes(0, 0, 0, 24, "ftypheic", 0, 0, 0, 0, "mif1"))).toBe("heic");
  expect(sniff(bytes("GIF89a"))).toBe("gif");
  expect(sniff(bytes("II*", 0, 8, 0, 0, 0))).toBe("tiff");
  expect(sniff(bytes("MZ just a program"))).toBeNull();
  expect(sniff(new Uint8Array())).toBeNull();
});

describe("photo details", () => {
  // A smallest JPG: start, frame of 2 by 3, scan, end.
  const jpg = bytes(0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 3, 0, 2, 1, 1, 0x11, 0, 0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 42, 0xff, 0xd9);
  const exif = bytes("MM", 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0);
  test("are added, read and removed", () => {
    const tagged = addExif(jpg, "jpg", exif, 2, 3, false);
    expect(readOrientation(readExif(tagged, "jpg"))).toBe(6);
    expect(readOrientation(uprightExif(exif))).toBe(1);
    expect(readSize(tagged, "jpg")).toEqual({ width: 2, height: 3 });
    expect(hasMetadata(jpg, "jpg")).toBe(false);
    // Which way is up has to stay, or the picture would lie on its side.
    expect(readOrientation(readExif(stripMetadata(tagged, "jpg"), "jpg"))).toBe(6);
    expect(stripMetadata(addExif(jpg, "jpg", uprightExif(exif), 2, 3, false), "jpg")).toEqual(jpg);
  });
  test("nonsense does not break it", () => {
    for (let length = 0; length < jpg.length; length++) {
      expect(() => { readExif(jpg.subarray(0, length), "jpg"); readSize(jpg.subarray(0, length), "jpg"); }).not.toThrow();
    }
  });
});

test("BMP rows go from the bottom up and are padded", () => {
  const image = { width: 1, height: 2, data: Uint8ClampedArray.of(1, 2, 3, 255, 4, 5, 6, 255) } as unknown as ImageData;
  const bmp = encodeBmp(image);
  expect(bmp.length).toBe(62);
  expect([...bmp.subarray(54)]).toEqual([6, 5, 4, 0, 3, 2, 1, 0]);
});

test("ICO points at each picture, and writes 256 as 0", () => {
  const ico = packIco([{ size: 16, data: bytes("ab") }, { size: 256, data: bytes("c") }]);
  const view = new DataView(ico.buffer);
  expect([ico[6], ico[22]]).toEqual([16, 0]);
  expect(String.fromCharCode(ico[view.getUint32(18, true)]!, ico[view.getUint32(34, true)]!)).toBe("ac");
});

test("crop areas keep their shape and stay inside", () => {
  const square = fitRatio(FULL, 1, 2);
  expect(square).toEqual({ x: 0.25, y: 0, width: 0.5, height: 1 });
  const free = dragCorner(FULL, "nw", 0.2, 0.3, null);
  [free.x, free.y, free.x + free.width, free.y + free.height].forEach((value, i) => expect(value).toBeCloseTo([0.2, 0.3, 1, 1][i]!));
  for (const corner of CORNERS) {
    for (const [x, y] of [[-1, -1], [2, 2], [0.5, 0.5], [-1, 2]] as const) {
      const area = dragCorner({ x: 0.2, y: 0.3, width: 0.4, height: 0.2 }, corner, x, y, 0.5);
      expect(area.width / area.height).toBeCloseTo(0.5);
      expect(Math.min(area.x, area.y)).toBeGreaterThanOrEqual(-1e-9);
      expect(Math.max(area.x + area.width, area.y + area.height)).toBeLessThanOrEqual(1 + 1e-9);
    }
  }
});

test("moving pages", () => {
  const move = (chosen: number[], to: number) => moveItems([1, 2, 3, 4, 5], (n) => chosen.includes(n), to);
  expect(move([1], 3)).toEqual([2, 3, 1, 4, 5]);
  expect(move([4, 5], 0)).toEqual([4, 5, 1, 2, 3]);
  expect(move([2, 4], 5)).toEqual([1, 3, 5, 2, 4]);
  expect(move([3], 2)).toEqual([1, 2, 3, 4, 5]);
});

test("one item moves", () => {
  expect(moveItem(countTo(4), 0, 2)).toEqual([1, 2, 0, 3]);
  expect(moveItem(countTo(4), 3, 0)).toEqual([3, 0, 1, 2]);
  // Taken out and put together, at the end when the place is too far.
  expect(placeItems(countTo(5), (n) => n === 1 || n === 3, 0)).toEqual([1, 3, 0, 2, 4]);
  expect(placeItems(countTo(5), (n) => n === 1 || n === 3, 9)).toEqual([0, 2, 4, 1, 3]);
});

test("areas move and grow without leaving the whole", () => {
  const area = { x: 0.25, y: 0.5, width: 0.5, height: 0.25 };
  expect(moveArea(area, 1, -1)).toEqual({ ...area, x: 0.5, y: 0 });
  expect(growArea(area, 0.25, 0.125, null)).toEqual({ ...area, width: 0.75, height: 0.375 });
  const kept = growArea(area, 5, 0, 2);
  expect(kept.width / kept.height).toBeCloseTo(2);
  expect(kept.x + kept.width).toBeLessThanOrEqual(1);
});

test("places on a picture, and scales that never enlarge", () => {
  const [whole, box] = [{ width: 100, height: 200 }, { width: 20, height: 10 }];
  expect(anchorPoint("tl", whole, box, 5)).toEqual([15, 10]);
  expect(anchorPoint("mc", whole, box, 5)).toEqual([50, 100]);
  expect(anchorPoint("br", whole, box, 5)).toEqual([85, 190]);
  expect(scaleToSide(whole, 100)).toBe(0.5);
  expect(scaleToSide(whole, 900)).toBe(1);
});

test("a box between two corners, and turns that go round", () => {
  expect(areaBetween({ x: 5, y: 1 }, { x: 2, y: 3 })).toEqual({ x: 2, y: 1, width: 3, height: 2 });
  expect([-90, 0, 360, 450].map(wholeTurn)).toEqual([270, 0, 0, 90]);
});

test("page numbers for files of different lengths", () => {
  expect(parseAnyPages("2, 5-8", 6)).toEqual([1, 4, 5]);
  expect(parseAnyPages("9", 6)).toEqual([]);
  expect(parseAnyPages("4-", 6)).toEqual([3, 4, 5]);
  expect(parseAnyPages("x", 6)).toBeNull();
  expect(parseAnyPages("1-999999999", 6)).toBeNull();
});

test("a key changes with settings and pictures, not with new copies", () => {
  const blob = new Blob(["a"]);
  expect(keyOf({ a: 1, picture: blob })).toBe(keyOf({ a: 1, picture: blob }));
  expect(keyOf(blob)).not.toBe(keyOf(new Blob(["a"])));
  expect(keyOf(new Set([1, 2]))).not.toBe(keyOf(new Set([1])));
});

test("Display P3 becomes sRGB, and grays stay the same", () => {
  const data = Uint8ClampedArray.of(234, 51, 35, 255, 128, 128, 128, 9, 0, 0, 0, 255, 255, 255, 255, 255);
  p3ToSrgb(data);
  [255, 0, 0, 255, 128, 128, 128, 9, 0, 0, 0, 255, 255, 255, 255, 255].forEach((value, i) => expect(Math.abs(data[i]! - value), `${i}`).toBeLessThanOrEqual(3));
});

test("an area gets larger and smaller around its middle, in its own shape", () => {
  const area = { x: 0.25, y: 0.25, width: 0.5, height: 0.25 };
  expect(scaleArea(area, 0.5)).toEqual({ x: 0.375, y: 0.3125, width: 0.25, height: 0.125 });
  // It stops at the edge, still in the same shape.
  expect(scaleArea(area, 10)).toEqual({ x: 0, y: 0.125, width: 1, height: 0.5 });
  const corner = scaleArea({ x: 0.75, y: 0.75, width: 0.25, height: 0.25 }, 2);
  expect(corner).toEqual({ x: 0.5, y: 0.5, width: 0.5, height: 0.5 });
  const tiny = scaleArea(area, 0.00001);
  expect(tiny.width / tiny.height).toBeCloseTo(2);
});

test("zooming goes from one level to the next", () => {
  expect(nextLevel(1, 1)).toBe(1.5);
  expect(nextLevel(1, -1)).toBe(0.75);
  expect(nextLevel(0.31, 1)).toBe(0.5);
  expect(nextLevel(0.31, -1)).toBe(0.25);
  expect(nextLevel(0.01, -1)).toBeLessThan(0.01);
  expect([enoughOf([10, 20, 40], 0), enoughOf([10, 20, 40], 11), enoughOf([10, 20, 40], 99)]).toEqual([10, 20, 40]);
});

test("a point of a turned picture, and the way back", () => {
  const [from, to] = [{ width: 200, height: 100 }, { width: 100, height: 200 }];
  const quarter = turnedPoint({ x: 0, y: 0 }, from, to, Math.PI / 2);
  expect(quarter.x).toBeCloseTo(100);
  expect(quarter.y).toBeCloseTo(0);
  const back = turnedPoint(turnedPoint({ x: 30, y: 80 }, from, to, 0.1), to, from, -0.1);
  expect(back.x).toBeCloseTo(30);
  expect(back.y).toBeCloseTo(80);
});
