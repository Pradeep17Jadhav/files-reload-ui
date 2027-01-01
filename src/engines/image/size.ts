import { areaInPixels, fitRatio, FULL, leaningBox, scaledSize, swapSides, type Size } from "../../lib/geometry";
import type { Op } from "./types";

/** How large pictures get, worked out without touching a pixel. The page needs this as much as the engine. */

type OpOf<T extends Op["type"]> = Extract<Op, { type: T }>;

export function resizedSize(op: OpOf<"resize">, { width, height }: Size): Size {
  let w: number;
  let h: number;
  if (op.unit === "percent") {
    w = (width * (op.width ?? op.height ?? 100)) / 100;
    h = (height * (op.height ?? op.width ?? 100)) / 100;
  } else if (op.fit === "exact" && op.width && op.height) {
    w = op.width;
    h = op.height;
  } else {
    const scale = Math.min(op.width ? op.width / width : Infinity, op.height ? op.height / height : Infinity);
    const s = Number.isFinite(scale) ? scale : 1;
    w = width * s;
    h = height * s;
  }
  if (!op.enlarge) {
    const s = Math.min(1, width / w, height / h);
    w *= s;
    h *= s;
  }
  return scaledSize({ width: w, height: h }, 1);
}

/** The whole with its frame, and where the picture lies in it. */
export function framed({ ratio, margin, foot, space = 1 }: Pick<OpOf<"frame">, "ratio" | "margin" | "foot" | "space">, { width, height }: Size): { size: Size; x: number; y: number } {
  const short = Math.min(width, height);
  const room = Math.round(short * margin);
  const below = Math.round(short * foot);
  let w = width + 2 * room;
  let h = height + 2 * room + below;
  if (ratio) {
    if (w / h < ratio) w = Math.round(h * ratio);
    else h = Math.round(w / ratio);
  }
  [w, h] = [Math.round(w * space), Math.round(h * space)];
  return { size: { width: w, height: h }, x: Math.floor((w - width) / 2), y: Math.floor((h - height - below) / 2) };
}

/** The size of a picture after one edit. */
function sizeAfterOne(size: Size, op: Op): Size {
  switch (op.type) {
    case "resize": return resizedSize(op, size);
    case "crop": return scaledSize(op, 1);
    case "rotate": {
      const straight = op.quarters % 2 ? swapSides(size) : size;
      return op.angle ? scaledSize(leaningBox(straight, op.angle), 1) : straight;
    }
    case "frame": return framed(op, size).size;
    case "square": return { width: op.size, height: op.size };
    default: return size;
  }
}
export const sizeAfter = (size: Size, ops: readonly Op[]): Size => ops.reduce(sizeAfterOne, size);

/** How a picture goes into a box of another shape: all of it, cut to fill it, with room at its sides, or pulled out of shape. */
export type BoxFit = "inside" | "cover" | "pad" | "exact";

/** Nothing around the picture yet. */
export const NO_FRAME: Omit<OpOf<"frame">, "type"> = { ratio: null, margin: 0, foot: 0, fill: "clear", color: "#ffffff", radius: 0, shadow: false };

/** The edits that bring a picture to a size. Only `inside` can end up smaller than the box, on one side. */
export function boxOps(size: Size, box: Size, fit: BoxFit): Op[] {
  const ratio = box.width / box.height;
  const resize: Op = { type: "resize", unit: "px", ...box, fit: fit === "inside" ? "inside" : "exact", enlarge: true };
  if (fit === "cover") return [{ type: "crop", ...areaInPixels(fitRatio(FULL, ratio, size.width / size.height), size), circle: false }, resize];
  if (fit === "pad") return [{ type: "frame", ...NO_FRAME, ratio }, resize];
  return [resize];
}
