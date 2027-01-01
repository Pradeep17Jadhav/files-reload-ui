import createCore from "tesseract.js-core/tesseract-core-simd-lstm.js";
import wasmUrl from "tesseract.js-core/tesseract-core-simd-lstm.wasm?url";
import { bytesOf } from "../../lib/blobs";
import { AppError } from "../../lib/errors";
import { turnedPoint, type Area, type Size } from "../../lib/geometry";
import { loadFile, once } from "../load";
import { surface } from "../image/canvas";
import type { Language } from "./languages";

/** A word with its place, as parts of the picture. */
export interface ReadWord extends Area {
  text: string;
}
export interface ReadPage {
  words: ReadWord[];
  /** All of it, with line breaks. */
  text: string;
  /** How sure the engine is, 0 to 100. */
  confidence: number;
}

/** One small file for each language, next to ours. Nothing is asked from the site of the engine. */
const FILES = import.meta.glob<string>("/node_modules/@tesseract.js-data/*/4.0.0_best_int/*.traineddata.gz", { query: "?url", import: "default" });

type Core = Awaited<ReturnType<typeof createCore>>;
type Engine = InstanceType<Core["TessBaseAPI"]>;

let engine: { name: string; api: Engine } | undefined;
let report: (value: number) => void = () => {};

const core = once(async () => createCore({
  wasmBinary: await loadFile(wasmUrl), TesseractProgress: (percent) => report(percent / 100),
  // It would write what it does to the console.
  print: () => {}, printErr: () => {},
}));

async function loadLanguage(m: Core, language: Language): Promise<void> {
  const url = await FILES[`/node_modules/@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`]!();
  const packed = new Uint8Array(await loadFile(url));
  // Some hosts unpack such a file on its way, and then it arrives as it is.
  const { gunzipSync } = await import("fflate");
  m.FS.writeFile(`${language}.traineddata`, packed[0] === 0x1f && packed[1] === 0x8b ? gunzipSync(packed) : packed);
}

async function engineFor(languages: readonly Language[]): Promise<{ m: Core; api: Engine }> {
  const m = await core();
  const name = languages.join("+");
  if (engine?.name !== name) {
    engine?.api.End();
    engine = undefined;
    await Promise.all(languages.map((language) => loadLanguage(m, language)));
    const api = new m.TessBaseAPI();
    const LSTM_ONLY = 1;
    if (api.Init(null, name, LSTM_ONLY) === -1) throw new AppError("internal");
    engine = { name, api };
  }
  return { m, api: engine.api };
}

interface Box {
  bbox: { x0: number; y0: number; x1: number; y1: number };
}
interface Layout {
  blocks: { paragraphs: { lines: (Box & { words: (Box & { text: string; confidence: number })[] })[] }[] }[];
}

/** Below this a "word" is nearly always a line, a stain or a part of a picture. */
const SURE = 30;

/** Lines that lean less than this, in radians, are read just as well as they are. */
const LEVEL = 0.005;

/** The picture with its lines made level, and with room around it, so that no corner is cut off. */
async function levelled(picture: Blob, angle: number): Promise<{ picture: Blob; size: Size }> {
  const bitmap = await createImageBitmap(picture);
  const { width, height } = bitmap;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const { canvas, ctx } = surface(width * Math.abs(cos) + height * Math.abs(sin), width * Math.abs(sin) + height * Math.abs(cos));
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(cos, sin, -sin, cos, canvas.width / 2, canvas.height / 2);
  ctx.drawImage(bitmap, -width / 2, -height / 2);
  bitmap.close();
  return { picture: await canvas.convertToBlob({ type: "image/png" }), size: { width: canvas.width, height: canvas.height } };
}

/** Reads the words in a JPG or a PNG. One that lies askew is made level first, since leaning words are often read wrongly. */
export async function recognize(picture: Blob, { width, height }: Size, languages: readonly Language[], progress: (value: number) => void): Promise<ReadPage> {
  const { m, api } = await engineFor(languages);
  report = progress;
  const show = async (file: Blob) => {
    m.FS.writeFile("/input", await bytesOf(file));
    if (api.SetImageFile(1, 0) === 1) throw new AppError("damaged");
  };
  await show(picture);
  api.FindLines();
  const lean = api.GetGradient();
  const level = Math.abs(lean) >= LEVEL ? await levelled(picture, lean) : null;
  if (level) await show(level.picture);
  api.Recognize(null);
  const { blocks } = JSON.parse(api.GetJSONText()) as Layout;
  const words: ReadWord[] = [];
  for (const line of blocks.flatMap((block) => block.paragraphs.flatMap(({ lines }) => lines))) {
    const good = line.words.filter(({ text, confidence }) => text.trim() && confidence >= SURE);
    const tall = Math.max(0, ...good.map(({ bbox }) => bbox.y1 - bbox.y0));
    // Words of a level line all get its height, so that selecting them looks even.
    const even = line.bbox.y1 - line.bbox.y0 < tall * 1.6;
    for (const { text, bbox } of good) {
      const [top, bottom] = even ? [line.bbox.y0, line.bbox.y1] : [bbox.y0, bbox.y1];
      const [w, h] = [bbox.x1 - bbox.x0, bottom - top];
      const middle = { x: bbox.x0 + w / 2, y: top + h / 2 };
      // Back to where the word is in the picture as it was.
      const { x, y } = level ? turnedPoint(middle, level.size, { width, height }, -lean) : middle;
      words.push({ text: text.trim(), x: (x - w / 2) / width, y: (y - h / 2) / height, width: w / width, height: h / height });
    }
  }
  const page = { words, text: words.length ? api.GetUTF8Text().trim() : "", confidence: api.MeanTextConf() };
  api.Clear();
  return page;
}
