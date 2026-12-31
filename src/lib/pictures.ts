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

/** A small picture turned to the right by quarters, after it was flipped. */
export async function turnedPicture(picture: Blob, { quarters, flipX, flipY }: { quarters: number; flipX: boolean; flipY: boolean }): Promise<Blob> {
  if (!quarters && !flipX && !flipY) return picture;
  const bitmap = await createImageBitmap(picture);
  const { width, height } = bitmap;
  const { canvas, ctx } = quarters % 2 ? drawing(height, width) : drawing(width, height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((quarters * Math.PI) / 2);
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  ctx.drawImage(bitmap, -width / 2, -height / 2);
  bitmap.close();
  return pngOf(canvas);
}

/** Every pixel of a small picture. */
export async function pixelsOf(picture: Blob): Promise<ImageData> {
  const bitmap = await createImageBitmap(picture);
  const { width, height } = bitmap;
  const { ctx } = drawing(width, height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return ctx.getImageData(0, 0, width, height);
}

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
