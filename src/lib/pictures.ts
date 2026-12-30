import { AppError } from "./errors";
import { detect, MIME } from "./fileType";
import { drawSvg } from "./svg";

/** Work with pictures on the page itself, for small ones. Large ones belong in the workers. */

export interface Drawing {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

/** A canvas to draw on and to read the pixels of. */
export function drawing(width: number, height: number): Drawing {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true })! };
}

export const pngOf = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new AppError("cant-write"))), MIME.png));

const SVG_WIDTH = 1500;

/** A chosen picture in a form that a worker can read: an SVG is drawn first. */
export async function readablePicture(file: File): Promise<Blob> {
  const kind = await detect(file);
  if (kind === "pdf") throw new AppError("unsupported");
  try {
    if (kind === "svg") {
      const bitmap = await drawSvg(file, SVG_WIDTH);
      const { canvas, ctx } = drawing(bitmap.width, bitmap.height);
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      return await pngOf(canvas);
    }
    (await createImageBitmap(file)).close();
    return file;
  } catch (error) {
    throw error instanceof AppError ? error : new AppError("damaged");
  }
}
