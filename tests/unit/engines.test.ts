import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { best, SIDE, squares } from "../../src/engines/image/face";
import { gifWriter, readGif } from "../../src/engines/image/gif";
import { concat, hasMetadata, stripMetadata, withoutDetails } from "../../src/engines/image/metadata";
import { readModel, runModel } from "../../src/engines/image/tflite";
import { loadFile, once } from "../../src/engines/load";

const text = (value: string) => new TextEncoder().encode(value);
const box = (type: string, data: string) => {
  const out = new Uint8Array(8 + data.length);
  new DataView(out.buffer).setUint32(0, out.length);
  out.set(text(type + data), 4);
  return out;
};

test("details are cut out of a JPEG XL file, and the picture stays", () => {
  const start = concat([Uint8Array.from([0, 0, 0, 12]), text("JXL "), Uint8Array.from([13, 10, 0x87, 10])]);
  const file = concat([start, box("ftyp", "jxl "), box("Exif", "0000SecretCam"), box("brob", "xml secret"), box("jxlc", "picture")]);
  expect(hasMetadata(file, "jxl")).toBe(true);
  const clean = stripMetadata(file, "jxl");
  expect(clean).toEqual(concat([start, box("ftyp", "jxl "), box("jxlc", "picture")]));
  expect(hasMetadata(clean, "jxl")).toBe(false);
  expect(hasMetadata(Uint8Array.from([0xff, 0x0a, 1, 2]), "jxl")).toBe(false);
});

test("an AVIF file only stays as it is when it is known to have no details", () => {
  const avif = (...boxes: Uint8Array[]) => concat([box("ftyp", "avif"), ...boxes, box("mdat", "picture")]);
  const listed = (type: string, number = "nn") => box("meta", `....infe\u0002...${number}pp${type}`);
  const clean = avif(listed("av01"));
  expect(withoutDetails(clean, "avif")).toEqual(clean);
  for (const file of [avif(listed("Exif")), avif(listed("mime", "nnnn")), avif(), avif(listed("av01"), box("moov", ""))]) {
    expect(hasMetadata(file, "avif")).toBe(true);
    expect(withoutDetails(file, "avif")).toBeNull();
  }
});

test("a TIFF with a camera or a place in it says so, and is never kept as it is", () => {
  const tiff = (tag: number) => {
    const file = new Uint8Array(26);
    const v = new DataView(file.buffer);
    file.set(text("II*\0"));
    v.setUint32(4, 8, true);
    v.setUint16(8, 1, true);
    v.setUint16(10, tag, true);
    return file;
  };
  expect(hasMetadata(tiff(34853), "tiff")).toBe(true);
  expect(hasMetadata(tiff(256), "tiff")).toBe(false);
  expect(withoutDetails(tiff(256), "tiff")).toBeNull();
});

test("an engine starts once, and again after a failure", async () => {
  let starts = 0;
  const engine = once(async () => {
    if (++starts === 1) throw new Error("no connection");
    return starts;
  });
  await expect(engine()).rejects.toThrow("no connection");
  expect(await Promise.all([engine(), engine()])).toEqual([2, 2]);
  expect(await engine()).toBe(2);
  await expect(loadFile("data:,abc").then((file) => file.byteLength)).resolves.toBe(3);
});

test("the face model runs, and sees nobody in an empty picture", () => {
  const file = readFileSync("src/engines/image/models/blaze_face_short_range.tflite");
  const model = readModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer);
  const out = runModel(model, new Float32Array(SIDE * SIDE * 3));
  expect(out.map(({ length }) => length).sort((a, b) => a - b)).toEqual([896, 896 * 16]);
  expect(Math.max(...out.find(({ length }) => length === 896)!)).toBeLessThan(0);
});

test("the same face is only kept once, and a wide picture is looked at everywhere", () => {
  const face = { x: 0.1, y: 0.1, width: 0.2, height: 0.2, score: 0.7 };
  expect(best([face, { ...face, x: 0.11, score: 0.9 }, { ...face, x: 0.7 }])).toHaveLength(2);
  const parts = squares(4000, 1000);
  expect(Math.max(...parts.map(({ x, side }) => x + side))).toBeGreaterThanOrEqual(4000);
  expect(Math.min(...parts.map(({ x }) => x))).toBeLessThanOrEqual(0);
});

test("a broken GIF does not hang", async () => {
  expect(typeof gifWriter).toBe("function");
  for (const cut of [6, 14, 40]) {
    try {
      readGif(new Uint8Array(readFileSync("tests/.files/moving.gif")).slice(0, cut));
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
    }
  }
});
