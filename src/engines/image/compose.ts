import type { Area, Size } from "../../lib/geometry";
import { release, surface, type Surface } from "./canvas";
import { decode } from "./decode";
import { applyOp } from "./ops";
import type { EditedSource } from "./types";

/** A picture in its place on a larger one. */
export interface Placed {
  /** Which of the pictures, from 0. */
  source: number;
  /** Its place, in pixels. */
  at: Area;
  /** The part of the picture that is shown, from 0 to 1. */
  from: Area;
  /** Of its corners, in pixels. */
  radius: number;
}

/** Several pictures on one: a row, a collage, or a frame of an animation. */
export interface Composition extends Size {
  /** Behind the pictures, or `null` for a clear background. */
  color: string | null;
  items: Placed[];
}

/** One picture with all edits that were made before. */
export async function openEdited({ source, before }: EditedSource): Promise<Surface> {
  let { image } = await decode(source);
  for (const op of before) image = await applyOp(image, op);
  return image;
}

/** Only one of the pictures is open at a time, so that many large photos fit into the memory. */
export async function compose(sources: readonly EditedSource[], { width, height, color, items }: Composition, progress: (value: number) => void = () => {}): Promise<Surface> {
  const out = surface(width, height);
  if (color) {
    out.ctx.fillStyle = color;
    out.ctx.fillRect(0, 0, width, height);
  }
  for (const [i, { source, at, from, radius }] of items.entries()) {
    const picture = await openEdited(sources[source]!);
    const [x, y] = [Math.round(at.x), Math.round(at.y)];
    // Edges that lie on each other must do so to the pixel.
    const size = { width: Math.max(1, Math.round(at.x + at.width) - x), height: Math.max(1, Math.round(at.y + at.height) - y) };
    const part = await applyOp(picture, {
      type: "crop", x: from.x * picture.canvas.width, y: from.y * picture.canvas.height, width: from.width * picture.canvas.width, height: from.height * picture.canvas.height, circle: false,
    });
    let small = await applyOp(part, { type: "resize", unit: "px", ...size, fit: "exact", enlarge: true });
    if (radius > 0) small = await applyOp(small, { type: "round", unit: "px", radii: [radius, radius, radius, radius] });
    out.ctx.drawImage(small.canvas, x, y);
    release(small);
    progress((i + 1) / items.length);
  }
  return out;
}
