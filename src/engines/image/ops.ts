import { anchorPoint, leaningBox, scaledSize, tilePoints, type Size } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { adjust } from "./adjust";
import { fromPixels, pixels, release, surface, type Surface } from "./canvas";
import { cleanPaper, straighten } from "./paper";
import { cutOut } from "./stroke";
import { drawTexts } from "./textBoxes";
import type { Op } from "./types";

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

export async function resizeTo(source: Surface, { width, height }: Size): Promise<Surface> {
  if (width === source.canvas.width && height === source.canvas.height) return source;
  surface(width, height); // Says "too large" before the long work.
  const { default: resize } = await import("@jsquash/resize");
  const input = pixels(source);
  release(source);
  return fromPixels(await resize(input, { width, height, method: "lanczos3", premultiply: true, linearRGB: true, fitMethod: "stretch" }));
}

function crop(source: Surface, op: OpOf<"crop">): Surface {
  const x = clamp(Math.round(op.x), 0, source.canvas.width - 1);
  const y = clamp(Math.round(op.y), 0, source.canvas.height - 1);
  const width = clamp(Math.round(op.width), 1, source.canvas.width - x);
  const height = clamp(Math.round(op.height), 1, source.canvas.height - y);
  const out = surface(width, height);
  out.ctx.drawImage(source.canvas, -x, -y);
  if (op.circle) {
    out.ctx.globalCompositeOperation = "destination-in";
    out.ctx.beginPath();
    out.ctx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    out.ctx.fill();
    out.ctx.globalCompositeOperation = "source-over";
  }
  release(source);
  return out;
}

function rotate(source: Surface, op: OpOf<"rotate">): Surface {
  const degrees = (((op.quarters * 90 + op.angle) % 360) + 360) % 360;
  if (degrees === 0 && !op.flipX && !op.flipY) return source;
  const { width: w, height: h } = source.canvas;
  const rad = (degrees * Math.PI) / 180;
  const quarter = degrees % 90 === 0;
  const cos = quarter ? Math.round(Math.cos(rad)) : Math.cos(rad);
  const sin = quarter ? Math.round(Math.sin(rad)) : Math.sin(rad);
  const width = Math.ceil(Math.abs(w * cos) + Math.abs(h * sin) - 1e-6);
  const height = Math.ceil(Math.abs(w * sin) + Math.abs(h * cos) - 1e-6);
  const out = surface(width, height);
  out.ctx.setTransform(cos, sin, -sin, cos, width / 2, height / 2);
  out.ctx.scale(op.flipX ? -1 : 1, op.flipY ? -1 : 1);
  if (quarter) out.ctx.imageSmoothingEnabled = false;
  out.ctx.drawImage(source.canvas, -w / 2, -h / 2);
  out.ctx.resetTransform();
  release(source);
  return out;
}

function round(source: Surface, op: OpOf<"round">): Surface {
  const { width, height } = source.canvas;
  const most = Math.min(width, height) / 2;
  const radii = op.radii.map((r) => clamp(op.unit === "percent" ? (r / 50) * most : r, 0, most));
  source.ctx.globalCompositeOperation = "destination-in";
  source.ctx.beginPath();
  source.ctx.roundRect(0, 0, width, height, radii);
  source.ctx.fill();
  source.ctx.globalCompositeOperation = "source-over";
  return source;
}

function flatten(source: Surface, color: string): Surface {
  source.ctx.globalCompositeOperation = "destination-over";
  source.ctx.fillStyle = color;
  source.ctx.fillRect(0, 0, source.canvas.width, source.canvas.height);
  source.ctx.globalCompositeOperation = "source-over";
  return source;
}

async function watermark(source: Surface, op: OpOf<"watermark">): Promise<Surface> {
  const { ctx, canvas } = source;
  const { width, height } = canvas;
  const bitmap = op.image ? await createImageBitmap(op.image) : null;
  if (!bitmap && !op.text.trim()) return source;
  const markWidth = (width * op.size) / 100;
  let markHeight: number;
  let draw: () => void;
  if (bitmap) {
    markHeight = (markWidth * bitmap.height) / bitmap.width;
    draw = () => ctx.drawImage(bitmap, -markWidth / 2, -markHeight / 2, markWidth, markHeight);
  } else {
    const font = (px: number) => `600 ${px}px system-ui, "Segoe UI", Roboto, "Noto Sans", sans-serif`;
    ctx.font = font(100);
    const px = Math.max(4, (markWidth / ctx.measureText(op.text).width) * 100);
    markHeight = px;
    ctx.font = font(px);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = op.color;
    draw = () => ctx.fillText(op.text, 0, 0);
  }
  const rad = (op.angle * Math.PI) / 180;
  const box = leaningBox({ width: markWidth, height: markHeight }, op.angle);
  const points = op.tiled ? tilePoints(canvas, box) : [anchorPoint(op.anchor, canvas, box, Math.min(width, height) * 0.03)];
  ctx.save();
  ctx.globalAlpha = op.opacity / 100;
  for (const [x, y] of points) {
    ctx.setTransform(Math.cos(rad), Math.sin(rad), -Math.sin(rad), Math.cos(rad), x, y);
    draw();
  }
  ctx.restore();
  bitmap?.close();
  return source;
}

/** Mixes each part of an area into few colors, so that nobody can work out what was there. */
function hide(source: Surface, op: OpOf<"blur">): Surface {
  const { ctx, canvas } = source;
  for (const area of op.areas) {
    const x = Math.max(0, Math.floor(area.x * canvas.width));
    const y = Math.max(0, Math.floor(area.y * canvas.height));
    const width = Math.min(canvas.width, Math.ceil((area.x + area.width) * canvas.width)) - x;
    const height = Math.min(canvas.height, Math.ceil((area.y + area.height) * canvas.height)) - y;
    if (width < 1 || height < 1) continue;
    ctx.save();
    ctx.beginPath();
    if (op.round) ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    else ctx.rect(x, y, width, height);
    ctx.clip();
    if (op.look === "color") {
      ctx.fillStyle = op.color;
      ctx.fillRect(x, y, width, height);
    } else {
      const cell = Math.max(width, height) / (12 - op.strength * 0.08);
      const across = Math.max(1, Math.round(width / cell));
      const down = Math.max(1, Math.round(height / cell));
      const small = surface(across, down);
      small.ctx.putImageData(averages(ctx.getImageData(x, y, width, height), across, down), 0, 0);
      ctx.imageSmoothingEnabled = op.look === "blur";
      ctx.drawImage(small.canvas, x, y, width, height);
      release(small);
    }
    ctx.restore();
  }
  return source;
}

/** The middle color of each cell. Drawing it smaller would skip pixels in some browsers. */
function averages({ data, width, height }: ImageData, across: number, down: number): ImageData {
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

async function square(source: Surface, op: OpOf<"square">): Promise<Surface> {
  const room = op.size * (1 - 2 * op.margin);
  const { width, height } = source.canvas;
  const small = await resizeTo(source, scaledSize(source.canvas, room / Math.max(width, height)));
  const out = surface(op.size, op.size);
  if (op.color) flatten(out, op.color);
  out.ctx.drawImage(small.canvas, Math.round((op.size - small.canvas.width) / 2), Math.round((op.size - small.canvas.height) / 2));
  release(small);
  return out;
}

export async function applyOp(image: Surface, op: Op): Promise<Surface> {
  switch (op.type) {
    case "resize": return resizeTo(image, resizedSize(op, image.canvas));
    case "crop": return crop(image, op);
    case "rotate": return rotate(image, op);
    case "round": return round(image, op);
    case "watermark": return watermark(image, op);
    case "blur": return hide(image, op);
    case "straighten": return straighten(image, op.corners);
    case "paper": return cleanPaper(image, op.look);
    case "cutout": return cutOut(image, op.mask, op.strokes);
    case "adjust": return adjust(image, op);
    case "texts": return drawTexts(image, op.texts);
    case "square": return square(image, op);
    case "flatten": return flatten(image, op.color);
  }
}

/** The same edit for a copy of the picture at another size. */
export function scaleOp(op: Op, s: number): Op {
  switch (op.type) {
    case "crop": return { ...op, x: op.x * s, y: op.y * s, width: op.width * s, height: op.height * s };
    case "round": return op.unit === "px" ? { ...op, radii: op.radii.map((r) => r * s) as typeof op.radii } : op;
    case "resize": return op.unit === "px"
      ? { ...op, width: op.width && op.width * s, height: op.height && op.height * s }
      : op;
    default: return op;
  }
}
