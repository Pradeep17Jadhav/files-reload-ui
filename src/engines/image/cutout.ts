import modelUrl from "./models/u2netp.onnx?url";
import * as ort from "onnxruntime-web/wasm";
import wasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { scaledSize, scaleToSide } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { fromPixels, pixels, surface, type Surface } from "./canvas";

/** The model looks at pictures of this size. */
const SIDE = 320;
/** Edges are drawn at this size, following the picture itself. */
const EDGE_SIDE = 1024;

let session: Promise<ort.InferenceSession> | undefined;

async function load(): Promise<ort.InferenceSession> {
  const [wasm, model] = await Promise.all([wasmUrl, modelUrl].map(async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new AppError("internal");
    return response.arrayBuffer();
  }));
  // Several threads would need headers that this site does not send.
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm!;
  ort.env.logLevel = "error";
  return ort.InferenceSession.create(new Uint8Array(model!), { executionProviders: ["wasm"] });
}

function scaledPixels(image: Surface, width: number, height: number): Uint8ClampedArray {
  const small = surface(width, height);
  small.ctx.fillStyle = "#fff";
  small.ctx.fillRect(0, 0, width, height);
  small.ctx.drawImage(image.canvas, 0, 0, width, height);
  return pixels(small).data;
}

/** What stands out in a picture, as white with an opacity: opaque where it is, and clear where the background is. */
export async function findCutout(image: Surface): Promise<Blob> {
  const engine = await (session ??= load().catch((error: unknown) => {
    session = undefined;
    throw error;
  }));
  const rgba = scaledPixels(image, SIDE, SIDE);
  const brightest = rgba.reduce((most, value, i) => (i % 4 === 3 ? most : Math.max(most, value)), 1);
  const input = new Float32Array(3 * SIDE * SIDE);
  const [middle, spread] = [[0.485, 0.456, 0.406], [0.229, 0.224, 0.225]];
  for (let i = 0; i < SIDE * SIDE; i++) {
    for (let c = 0; c < 3; c++) input[c * SIDE * SIDE + i] = (rgba[i * 4 + c]! / brightest - middle[c]!) / spread[c]!;
  }
  const results = await engine.run({ [engine.inputNames[0]!]: new ort.Tensor("float32", input, [1, 3, SIDE, SIDE]) });
  const values = results[engine.outputNames[0]!]!.data as Float32Array;
  let [low, high] = [Infinity, -Infinity];
  for (const value of values) [low, high] = [Math.min(low, value), Math.max(high, value)];
  const rough = new ImageData(SIDE, SIDE);
  values.forEach((value, i) => { rough.data.set([255, 255, 255, (255 * (value - low)) / (high - low || 1)], i * 4); });

  const { width, height } = scaledSize(image.canvas, scaleToSide(image.canvas, EDGE_SIDE));
  const large = surface(width, height);
  large.ctx.drawImage(fromPixels(rough).canvas, 0, 0, width, height);
  const mask = pixels(large);
  const picture = scaledPixels(image, width, height);
  const gray = Float32Array.from({ length: width * height }, (_, i) => (0.3 * picture[i * 4]! + 0.59 * picture[i * 4 + 1]! + 0.11 * picture[i * 4 + 2]!) / 255);
  const fine = followEdges(gray, Float32Array.from({ length: width * height }, (_, i) => mask.data[i * 4 + 3]! / 255), width, height);
  for (let i = 0; i < fine.length; i++) {
    const x = clamp((fine[i]! - 0.12) / 0.76, 0, 1);
    mask.data.set([255, 255, 255, 255 * x * x * (3 - 2 * x)], i * 4);
  }
  return fromPixels(mask).canvas.convertToBlob({ type: MIME.png });
}

/** Moves the soft edges of a mask onto the edges of the picture (a guided filter, by He, Sun and Tang). */
export function followEdges(gray: Float32Array, mask: Float32Array, width: number, height: number): Float32Array {
  const radius = Math.max(2, Math.round(Math.max(width, height) / 128));
  /** How much brightness has to change to count as an edge. */
  const LEAST = 6e-4;
  const mean = (values: Float32Array) => boxMean(values, width, height, radius);
  const times = (a: Float32Array, b: Float32Array) => a.map((value, i) => value * b[i]!);
  const [grayMean, maskMean, both, squared] = [mean(gray), mean(mask), mean(times(gray, mask)), mean(times(gray, gray))];
  const slope = both.map((value, i) => (value - grayMean[i]! * maskMean[i]!) / (squared[i]! - grayMean[i]! ** 2 + LEAST));
  const offset = maskMean.map((value, i) => value - slope[i]! * grayMean[i]!);
  const [slopes, offsets] = [mean(slope), mean(offset)];
  return gray.map((value, i) => clamp(slopes[i]! * value + offsets[i]!, 0, 1));
}

/** The average around each point, in the same time for any radius. */
function boxMean(values: Float32Array, width: number, height: number, radius: number): Float32Array {
  const pass = (from: Float32Array, count: number, length: number, step: number, next: number) => {
    const to = new Float32Array(from.length);
    for (let line = 0; line < count; line++) {
      const start = line * next;
      let [sum, inside] = [0, 0];
      for (let i = -radius; i < length; i++) {
        if (i + radius < length) { sum += from[start + (i + radius) * step]!; inside++; }
        if (i - radius > 0) { sum -= from[start + (i - radius - 1) * step]!; inside--; }
        if (i >= 0) to[start + i * step] = sum / inside;
      }
    }
    return to;
  };
  return pass(pass(values, height, width, 1, width), width, height, width, 1);
}
