import modelUrl from "./models/u2netp.onnx?url";
import * as ort from "onnxruntime-web/wasm";
import wasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { MIME } from "../../lib/fileType";
import { scaledSize, scaleToSide } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { loadFile, once } from "../load";
import { fromPixels, release, scaledPixels, type Surface } from "./canvas";
import { boxMean } from "./smooth";

/** The model looks at pictures of this size. */
const SIDE = 320;
/** Edges are drawn at this size, following the picture itself. */
const EDGE_SIDE = 1024;

const session = once(async () => {
  const [wasm, model] = await Promise.all([loadFile(wasmUrl), loadFile(modelUrl)]);
  // Several threads would need headers that this site does not send.
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm;
  ort.env.logLevel = "error";
  return ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ["wasm"] });
});

/** What stands out in a picture, as white with an opacity: opaque where it is, and clear where the background is. */
export async function findCutout(image: Surface): Promise<Blob> {
  const engine = await session();
  const rgba = scaledPixels(image, { width: SIDE, height: SIDE }, "#fff").data;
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

  const size = scaledSize(image.canvas, scaleToSide(image.canvas, EDGE_SIDE));
  const { width, height } = size;
  const small = fromPixels(rough);
  const mask = scaledPixels(small, size);
  release(small);
  const picture = scaledPixels(image, size, "#fff").data;
  const gray = Float32Array.from({ length: width * height }, (_, i) => (0.3 * picture[i * 4]! + 0.59 * picture[i * 4 + 1]! + 0.11 * picture[i * 4 + 2]!) / 255);
  const fine = followEdges(gray, Float32Array.from({ length: width * height }, (_, i) => mask.data[i * 4 + 3]! / 255), width, height);
  for (let i = 0; i < fine.length; i++) {
    const x = clamp((fine[i]! - 0.12) / 0.76, 0, 1);
    mask.data.set([255, 255, 255, 255 * x * x * (3 - 2 * x)], i * 4);
  }
  return fromPixels(mask).canvas.convertToBlob({ type: MIME.png });
}

/** Moves the soft edges of a mask onto the edges of the picture (a guided filter, by He, Sun and Tang). */
function followEdges(gray: Float32Array, mask: Float32Array, width: number, height: number): Float32Array {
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
