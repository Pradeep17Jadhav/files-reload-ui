import type { Size } from "../../lib/geometry";
import { release, surface, type Surface } from "./canvas";

/** A line that was drawn by hand. */
export interface Line {
  /** Places from 0 to 1. */
  points: [x: number, y: number][];
  /** Its width, as a part of the width of the picture. */
  size: number;
}

/** A line that corrects the cut-out. */
export interface Stroke extends Line {
  /** Brings a part back, or takes it away. */
  keep: boolean;
}

/** Draws a line by hand. Used for the picture and, while the line is being drawn, for the page. */
export function drawLine(ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D, { points, size }: Line, { width, height }: Size = ctx.canvas): void {
  ctx.lineWidth = Math.max(1, size * width);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x * width, y * height));
  if (points.length === 1) ctx.lineTo(points[0]![0] * width + 0.01, points[0]![1] * height);
  ctx.stroke();
}

/** Leaves only what the mask and the lines by hand keep. */
export async function cutOut(image: Surface, mask: Blob | null, strokes: readonly Stroke[]): Promise<Surface> {
  const { width, height } = image.canvas;
  const kept = surface(width, height);
  kept.ctx.fillStyle = kept.ctx.strokeStyle = "#fff";
  if (mask) {
    const bitmap = await createImageBitmap(mask);
    kept.ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
  } else kept.ctx.fillRect(0, 0, width, height);
  for (const stroke of strokes) {
    kept.ctx.globalCompositeOperation = stroke.keep ? "source-over" : "destination-out";
    drawLine(kept.ctx, stroke);
  }
  image.ctx.globalCompositeOperation = "destination-in";
  image.ctx.drawImage(kept.canvas, 0, 0);
  image.ctx.globalCompositeOperation = "source-over";
  release(kept);
  return image;
}
