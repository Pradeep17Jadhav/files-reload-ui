import createCore from "tesseract.js-core/tesseract-core-simd-lstm.js";
import wasmUrl from "tesseract.js-core/tesseract-core-simd-lstm.wasm?url";
import { bytesOf } from "../../lib/blobs";
import { AppError } from "../../lib/errors";
import type { Area } from "../../lib/geometry";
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

let core: Promise<Core> | undefined;
let engine: { name: string; api: Engine } | undefined;
let report: (value: number) => void = () => {};

async function load(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new AppError("internal");
  return response;
}

async function loadCore(): Promise<Core> {
  const wasmBinary = await (await load(wasmUrl)).arrayBuffer();
  // It would write what it does to the console.
  return createCore({ wasmBinary, print: () => {}, printErr: () => {}, TesseractProgress: (percent) => report(percent / 100) });
}

async function loadLanguage(m: Core, language: Language): Promise<void> {
  const url = await FILES[`/node_modules/@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`]!();
  const packed = new Uint8Array(await (await load(url)).arrayBuffer());
  // Some hosts unpack such a file on its way, and then it arrives as it is.
  const { gunzipSync } = await import("fflate");
  m.FS.writeFile(`${language}.traineddata`, packed[0] === 0x1f && packed[1] === 0x8b ? gunzipSync(packed) : packed);
}

async function engineFor(languages: readonly Language[]): Promise<{ m: Core; api: Engine }> {
  const m = await (core ??= loadCore().catch((error: unknown) => {
    core = undefined;
    throw error;
  }));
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

/** Reads the words in a JPG or a PNG. */
export async function recognize(picture: Blob, { width, height }: { width: number; height: number }, languages: readonly Language[], progress: (value: number) => void): Promise<ReadPage> {
  const { m, api } = await engineFor(languages);
  report = progress;
  m.FS.writeFile("/input", await bytesOf(picture));
  if (api.SetImageFile(1, 0) === 1) throw new AppError("damaged");
  api.Recognize(null);
  const { blocks } = JSON.parse(api.GetJSONText()) as Layout;
  const words: ReadWord[] = [];
  for (const line of blocks.flatMap((block) => block.paragraphs.flatMap(({ lines }) => lines))) {
    const good = line.words.filter(({ text, confidence }) => text.trim() && confidence >= SURE);
    const tall = Math.max(0, ...good.map(({ bbox }) => bbox.y1 - bbox.y0));
    // Words of a level line all get its height, so that selecting them looks even.
    const level = line.bbox.y1 - line.bbox.y0 < tall * 1.6;
    for (const { text, bbox } of good) {
      const [top, bottom] = level ? [line.bbox.y0, line.bbox.y1] : [bbox.y0, bbox.y1];
      words.push({ text: text.trim(), x: bbox.x0 / width, y: top / height, width: (bbox.x1 - bbox.x0) / width, height: (bottom - top) / height });
    }
  }
  const page = { words, text: words.length ? api.GetUTF8Text().trim() : "", confidence: api.MeanTextConf() };
  api.Clear();
  return page;
}
