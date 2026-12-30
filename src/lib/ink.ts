import { clamp } from "./numbers";
import { scaledSize, scaleToSide } from "./geometry";
import { drawing, pngOf, type Drawing } from "./pictures";

/** A signature as a picture with a clear background. */
export interface Ink {
  blob: Blob;
  /** Width by height. */
  ratio: number;
}

export type Point = [x: number, y: number];

export function paintStrokes(ctx: CanvasRenderingContext2D, strokes: readonly Point[][], scale: number, color: string): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.6 * scale;
  ctx.strokeStyle = color;
  for (const stroke of strokes) {
    const [first, ...rest] = stroke.map(([x, y]): Point => [x * scale, y * scale]);
    if (!first) continue;
    ctx.beginPath();
    ctx.moveTo(...first);
    if (!rest.length) ctx.lineTo(first[0] + 0.1, first[1]);
    // Through the middles between the points, so that corners become curves.
    rest.forEach(([x, y], i) => {
      const [nextX, nextY] = rest[i + 1] ?? [x, y];
      ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    });
    ctx.stroke();
  }
}

/** Cuts away the empty space around what was drawn. `null` when there is nothing. */
async function trimmed({ canvas, ctx }: Drawing): Promise<Ink | null> {
  const { width, height } = canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! < 16) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  if (right < 0) return null;
  const cut = drawing(right - left + 1, bottom - top + 1);
  cut.ctx.drawImage(canvas, -left, -top);
  return { blob: await pngOf(cut.canvas), ratio: cut.canvas.width / cut.canvas.height };
}

/** Much larger than it was drawn on the screen, so that it is sharp on paper. */
const PAPER_SCALE = 5;

export function drawnInk(strokes: readonly Point[][], width: number, height: number, color: string): Promise<Ink | null> {
  const large = drawing(width * PAPER_SCALE, height * PAPER_SCALE);
  paintStrokes(large.ctx, strokes, PAPER_SCALE, color);
  return trimmed(large);
}

/** Words in a font like handwriting. The fonts are those of this device, since none may come from elsewhere. */
export async function typedInk(text: string, family: string, color: string): Promise<Ink | null> {
  const font = `160px ${family}`;
  const measure = drawing(1, 1).ctx;
  measure.font = font;
  const page = drawing(Math.min(6000, Math.ceil(measure.measureText(text).width) + 200), 420);
  const { ctx, canvas } = page;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 100, 210, canvas.width - 200);
  return trimmed(page);
}

/** A photo or a scan of a signature. Its paper can be made clear. */
export async function pictureInk(file: Blob, clearPaper: boolean): Promise<Ink | null> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = scaledSize(bitmap, scaleToSide(bitmap, 1600));
  const page = drawing(width, height);
  page.ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  if (clearPaper) clearThePaper(page);
  return trimmed(page);
}

function clearThePaper({ canvas, ctx }: Drawing): void {
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  const light = (i: number) => data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11;
  // The paper is what most of the picture looks like, also when it is a little gray.
  const counts = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) counts[Math.round(light(i))]!++;
  const paper = counts.indexOf(Math.max(...counts));
  for (let i = 0; i < data.length; i += 4) data[i + 3]! *= clamp((paper - 30 - light(i)) / 50, 0, 1);
  ctx.putImageData(image, 0, 0);
}
