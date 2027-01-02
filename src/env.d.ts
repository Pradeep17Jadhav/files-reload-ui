/// <reference types="vite/client" />
declare module "virtual:licenses" {
  const list: { name: string; version: string; license: string; url: string; text: string }[];
  export default list;
}
declare module "gifenc" {
  export function quantize(rgba: Uint8Array | Uint8ClampedArray, colors: number, options?: { format?: "rgb565" | "rgba4444" }): number[][];
  export function applyPalette(rgba: Uint8Array | Uint8ClampedArray, palette: number[][]): Uint8Array;
  export function GIFEncoder(): {
    writeFrame(index: Uint8Array, width: number, height: number, options: { palette: number[][]; delay?: number; repeat?: number; dispose?: number; transparent?: boolean; transparentIndex?: number }): void;
    finish(): void;
    bytes(): Uint8Array;
  };
}
declare module "signalsmith-stretch" {
  /** Added in vite.config.ts. Pointers are places in `HEAP8`. */
  interface StretchEngine {
    HEAP8: Int8Array<ArrayBuffer>;
    _main(): void;
    _presetDefault(channels: number, rate: number): void;
    _setTransposeSemitones(semitones: number, tonality: number): void;
    _setFormantSemitones(semitones: number, compensate: boolean): void;
    _inputLatency(): number;
    _outputLatency(): number;
    /** Room for what goes in, and behind it for what comes out. */
    _setBuffers(channels: number, length: number): number;
    _process(input: number, output: number): void;
  }
  export const createEngine: () => Promise<StretchEngine>;
}
declare module "imagetracerjs" {
  const tracer: { imagedataToSVG(image: ImageData, options: Record<string, number | boolean>): string };
  export default tracer;
}
declare module "*.mjs" {
  export const HEADERS: Record<string, string>;
}
declare module "tesseract.js-core/tesseract-core-simd-lstm.js" {
  interface Engine {
    Init(path: null, languages: string, mode: number): number;
    SetImageFile(exif: number, angle: number): number;
    Recognize(monitor: null): number;
    FindLines(): number;
    /** How far the lines lean, in radians, once they were found. */
    GetGradient(): number;
    GetJSONText(): string;
    GetUTF8Text(): string;
    MeanTextConf(): number;
    Clear(): void;
    End(): void;
  }
  interface Core {
    FS: { writeFile(path: string, data: Uint8Array): void };
    TessBaseAPI: new () => Engine;
  }
  export default function create(options: {
    wasmBinary: ArrayBuffer;
    print(text: string): void;
    printErr(text: string): void;
    TesseractProgress(percent: number): void;
  }): Promise<Core>;
}
