import modelUrl from "./models/blaze_face_short_range.tflite?url";
import { AppError } from "../../lib/errors";
import type { Area } from "../../lib/geometry";
import { readModel, runModel, type Model } from "./tflite";

/** The model looks at pictures of this size. */
export const SIDE = 128;

/** The middles of the places the model reports on, in its own order: 2 for each 8 pixels, then 6 for each 16. */
const PLACES = [[8, 2], [16, 6]].flatMap(([step, times]) =>
  Array.from({ length: (SIDE / step!) ** 2 * times! }, (_, i) => {
    const cell = Math.floor(i / times!);
    const across = SIDE / step!;
    return [((cell % across) + 0.5) / across, (Math.floor(cell / across) + 0.5) / across] as const;
  }));

export interface Face extends Area {
  score: number;
}

/** Faces in one square of RGB values from -1 to 1. */
export function facesIn(model: Model, rgb: Float32Array, atLeast: number): Face[] {
  const [boxes, scores] = runModel(model, rgb) as [Float32Array, Float32Array];
  const found: Face[] = [];
  PLACES.forEach(([middleX, middleY], i) => {
    const score = 1 / (1 + Math.exp(-scores[i]!));
    if (score < atLeast) return;
    const [x, y, width, height] = Array.from(boxes.subarray(i * 16, i * 16 + 4), (value) => value / SIDE) as [number, number, number, number];
    found.push({ x: middleX + x - width / 2, y: middleY + y - height / 2, width, height, score });
  });
  return best(found);
}

const overlap = (a: Area, b: Area) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/** One box for each face: the surest of those that lie on each other. */
export function best(faces: Face[]): Face[] {
  const kept: Face[] = [];
  for (const face of [...faces].sort((a, b) => b.score - a.score)) {
    const same = kept.some((other) => overlap(face, other) > 0.35 * Math.min(face.width * face.height, other.width * other.height));
    if (!same) kept.push(face);
  }
  return kept;
}

/** Squares to look at, in pixels: the whole picture, then parts of it, since the model does not see small faces. */
export function squares(width: number, height: number): { x: number; y: number; side: number }[] {
  const long = Math.max(width, height);
  const out = [{ x: (width - long) / 2, y: (height - long) / 2, side: long }];
  for (const side of [long / 2, long / 4]) {
    if (side < 96) break;
    const places = (total: number) => {
      const count = total <= side ? 1 : Math.ceil((total - side) / (side * 0.6)) + 1;
      return Array.from({ length: count }, (_, i) => (count === 1 ? (total - side) / 2 : (i * (total - side)) / (count - 1)));
    };
    for (const y of places(height)) for (const x of places(width)) out.push({ x, y, side });
  }
  return out;
}

let model: Promise<Model> | undefined;
async function load(): Promise<Model> {
  const response = await fetch(modelUrl);
  if (!response.ok) throw new AppError("internal");
  return readModel(await response.arrayBuffer());
}

/** Room around a face, since the model only marks it from the eyebrows to the chin. */
function roomy({ x, y, width, height }: Area): Area {
  const left = Math.max(0, x - width * 0.15);
  const top = Math.max(0, y - height * 0.4);
  const right = Math.min(1, x + width * 1.15);
  const bottom = Math.min(1, y + height * 1.15);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Faces as parts of the picture, from 0 to 1. Runs in the worker, on this device. */
export async function findFaces(picture: OffscreenCanvas, progress: (value: number) => void = () => {}): Promise<Area[]> {
  const network = await (model ??= load());
  const { width, height } = picture;
  const canvas = new OffscreenCanvas(SIDE, SIDE);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  const found: Face[] = [];
  const all = squares(width, height);
  for (const [i, { x, y, side }] of all.entries()) {
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.drawImage(picture, x, y, side, side, 0, 0, SIDE, SIDE);
    const { data } = ctx.getImageData(0, 0, SIDE, SIDE);
    const rgb = new Float32Array(SIDE * SIDE * 3);
    for (let from = 0, to = 0; from < data.length; from += 4) for (let c = 0; c < 3; c++) rgb[to++] = data[from + c]! / 127.5 - 1;
    for (const face of facesIn(network, rgb, i ? 0.7 : 0.5)) {
      // Half a face at the edge of a part is whole in the part beside it.
      const cut = (at: number, size: number, start: number, total: number) =>
        (at < 0.01 && start > 1) || (at + size > 0.99 && start + side < total - 1);
      if (i && (cut(face.x, face.width, x, width) || cut(face.y, face.height, y, height))) continue;
      found.push({ score: face.score, x: (x + face.x * side) / width, y: (y + face.y * side) / height, width: (face.width * side) / width, height: (face.height * side) / height });
    }
    progress((i + 1) / all.length);
  }
  return best(found).map(roomy);
}
