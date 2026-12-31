import { AppError } from "../../lib/errors";
import type { Size } from "../../lib/geometry";

export interface Surface {
  canvas: OffscreenCanvas;
  ctx: OffscreenCanvasRenderingContext2D;
}

const MAX_SIDE = 32_767;
export const MAX_PIXELS = 200_000_000;

export function checkSize(width: number, height: number): void {
  if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) throw new AppError("too-large");
}

/** A canvas that is known to work. One that is too large for the device stays blank without any error. */
export function surface(width: number, height: number): Surface {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  checkSize(w, h);
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new AppError("too-large");
  if (w * h > 10_000_000) {
    ctx.fillRect(w - 1, h - 1, 1, 1);
    let works = false;
    try {
      works = ctx.getImageData(w - 1, h - 1, 1, 1).data[3] === 255;
    } catch {
      // Reported below.
    }
    if (!works) throw new AppError("too-large");
    ctx.clearRect(w - 1, h - 1, 1, 1);
  }
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

/** Gives the pixels back at once instead of when the garbage collector gets to it. */
export function release(s: Surface): void {
  s.canvas.width = 0;
  s.canvas.height = 0;
}

export const pixels = ({ canvas, ctx }: Surface): ImageData => ctx.getImageData(0, 0, canvas.width, canvas.height);

export function fromPixels(image: ImageData): Surface {
  const s = surface(image.width, image.height);
  s.ctx.putImageData(image, 0, 0);
  return s;
}

/** A copy at another size, drawn by the browser: much faster than `resizeTo`, and good enough to look at or to measure. */
export function scaledCopy({ canvas }: Surface, { width, height }: Size, background?: string): Surface {
  const copy = surface(width, height);
  if (background) {
    copy.ctx.fillStyle = background;
    copy.ctx.fillRect(0, 0, copy.canvas.width, copy.canvas.height);
  }
  copy.ctx.drawImage(canvas, 0, 0, copy.canvas.width, copy.canvas.height);
  return copy;
}

/** Only the pixels of such a copy. */
export function scaledPixels(source: Surface, size: Size, background?: string): ImageData {
  const copy = scaledCopy(source, size, background);
  const image = pixels(copy);
  release(copy);
  return image;
}

export function hasAlpha(image: ImageData): boolean {
  const words = new Uint32Array(image.data.buffer, image.data.byteOffset, image.data.byteLength >> 2);
  for (let i = 0; i < words.length; i++) if (words[i]! >>> 24 !== 255) return true;
  return false;
}
