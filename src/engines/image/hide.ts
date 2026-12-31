import type { Area } from "../../lib/geometry";
import { fromPixels, release, surface, type Surface } from "./canvas";
import { channelOf, soften } from "./smooth";
import { drawLine, type Line } from "./stroke";

/** Hides parts of a picture. */
export interface Hiding {
  areas: Area[];
  /** Painted by hand. */
  lines: Line[];
  /** Blurred, in large squares, or covered with a color. */
  look: "blur" | "pixels" | "color";
  /** 1 to 100. */
  strength: number;
  color: string;
  /** Areas are ellipses. */
  round: boolean;
  /** How far the edge fades out, 0 to 100. The fade lies outside, so that all of the area stays hidden. */
  soft: number;
  /** 1 to 100. Anything below 100 lets some of the picture through. */
  opacity: number;
}

interface Mark {
  /** The part that is hidden, in pixels. */
  box: Area;
  /** Width of the edge that fades out, in pixels. */
  fade: number;
  /** Side of the squares that the picture is mixed into. */
  cell: number;
  /** Draws its shape, wider by some pixels on each side. The context is laid out in pixels of the picture. */
  draw(ctx: OffscreenCanvasRenderingContext2D, wider: number): void;
}

/** Masks with a soft edge need no more than this. */
const MASK_SIDE = 1000;

export function hide(source: Surface, op: Hiding): Surface {
  const { width, height } = source.canvas;
  for (const area of op.areas) {
    const x = Math.max(0, Math.floor(area.x * width));
    const y = Math.max(0, Math.floor(area.y * height));
    const box = {
      x, y, width: Math.min(width, Math.ceil((area.x + area.width) * width)) - x, height: Math.min(height, Math.ceil((area.y + area.height) * height)) - y,
    };
    if (box.width < 1 || box.height < 1) continue;
    cover(source, op, {
      box,
      fade: (Math.min(box.width, box.height) * op.soft) / 200,
      cell: Math.max(box.width, box.height) / (12 - op.strength * 0.08),
      draw: (ctx, wider) => {
        ctx.beginPath();
        if (op.round) ctx.ellipse(box.x + box.width / 2, box.y + box.height / 2, box.width / 2 + wider, box.height / 2 + wider, 0, 0, Math.PI * 2);
        else ctx.roundRect(box.x - wider, box.y - wider, box.width + 2 * wider, box.height + 2 * wider, wider);
        ctx.fill();
      },
    });
  }
  for (const line of op.lines) {
    const wide = Math.max(1, line.size * width);
    const [xs, ys] = [line.points.map(([x]) => x * width), line.points.map(([, y]) => y * height)];
    const [left, top] = [Math.min(...xs) - wide / 2, Math.min(...ys) - wide / 2];
    cover(source, op, {
      box: { x: left, y: top, width: Math.max(...xs) + wide / 2 - left, height: Math.max(...ys) + wide / 2 - top },
      fade: (wide * op.soft) / 200,
      cell: wide / (5 - op.strength * 0.04),
      draw: (ctx, wider) => drawLine(ctx, { ...line, size: (wide + 2 * wider) / width }, { width, height }),
    });
  }
  return source;
}

/** Puts something in the place of a mark, and nothing of what was there stays behind. */
function cover(source: Surface, { look, color, opacity }: Hiding, mark: Mark): void {
  const { ctx, canvas } = source;
  const { box, fade, cell } = mark;
  const x = Math.max(0, Math.floor(box.x - fade));
  const y = Math.max(0, Math.floor(box.y - fade));
  const width = Math.min(canvas.width, Math.ceil(box.x + box.width + fade)) - x;
  const height = Math.min(canvas.height, Math.ceil(box.y + box.height + fade)) - y;
  if (width < 1 || height < 1) return;
  const place: Area = { x, y, width, height };
  const mask = maskOf(mark, place);
  const layer = surface(width, height);
  if (look === "color") {
    layer.ctx.fillStyle = color;
    layer.ctx.fillRect(0, 0, width, height);
  } else {
    const across = Math.max(1, Math.round(width / cell));
    const down = Math.max(1, Math.round(height / cell));
    const small = fromPixels(averages(ctx.getImageData(x, y, width, height), across, down));
    layer.ctx.imageSmoothingEnabled = look === "blur";
    layer.ctx.drawImage(small.canvas, 0, 0, width, height);
    release(small);
  }
  layer.ctx.imageSmoothingEnabled = true;
  layer.ctx.globalCompositeOperation = "destination-in";
  layer.ctx.drawImage(mask.canvas, 0, 0, width, height);
  // First a hole of exactly this shape, then what goes there. Drawing over it would let clear pictures shine through.
  ctx.save();
  ctx.globalAlpha = opacity / 100;
  ctx.globalCompositeOperation = "destination-out";
  ctx.drawImage(mask.canvas, x, y, width, height);
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(layer.canvas, x, y);
  ctx.restore();
  release(mask);
  release(layer);
}

/** White where the mark is, and clear around it. */
function maskOf({ fade, draw }: Mark, { x, y, width, height }: Area): Surface {
  const scale = fade < 1 ? 1 : Math.min(1, MASK_SIDE / Math.max(width, height));
  const mask = surface(width * scale, height * scale);
  const { ctx, canvas } = mask;
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, (-x * canvas.width) / width, (-y * canvas.height) / height);
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  draw(ctx, fade / 2);
  ctx.resetTransform();
  // Averaging twice reaches twice as far as its radius, which ends right where the area begins.
  const radius = Math.floor((fade * scale) / 4);
  if (radius >= 1) {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const soft = soften(channelOf(image.data, 3), canvas.width, canvas.height, radius);
    for (let i = 0, at = 0; i < soft.length; i++, at += 4) {
      image.data[at] = image.data[at + 1] = image.data[at + 2] = 255;
      image.data[at + 3] = Math.round(soft[i]!);
    }
    ctx.putImageData(image, 0, 0);
  }
  return mask;
}

/** The middle color of each cell. Drawing it smaller would skip pixels in some browsers. */
export function averages({ data, width, height }: ImageData, across: number, down: number): ImageData {
  const sums = new Float64Array(across * down * 5);
  for (let y = 0, i = 0; y < height; y++) {
    const row = Math.min(down - 1, Math.floor((y * down) / height)) * across;
    for (let x = 0; x < width; x++, i += 4) {
      const at = (row + Math.min(across - 1, Math.floor((x * across) / width))) * 5;
      const alpha = data[i + 3]!;
      for (let c = 0; c < 3; c++) sums[at + c]! += data[i + c]! * alpha;
      sums[at + 3]! += alpha;
      sums[at + 4]!++;
    }
  }
  const out = new ImageData(across, down);
  for (let i = 0, at = 0; i < out.data.length; i += 4, at += 5) {
    const alpha = sums[at + 3]!;
    for (let c = 0; c < 3; c++) out.data[i + c] = alpha ? sums[at + c]! / alpha : 0;
    out.data[i + 3] = alpha / Math.max(1, sums[at + 4]!);
  }
  return out;
}
