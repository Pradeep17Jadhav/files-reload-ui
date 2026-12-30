import { release, surface, type Surface } from "./canvas";
import { fromPixels, pixels } from "./canvas";
import type { Anchor, Op } from "./types";

type OpOf<T extends Op["type"]> = Extract<Op, { type: T }>;

export function resizedSize(op: OpOf<"resize">, width: number, height: number): { width: number; height: number } {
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
  return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
}

export async function resizeTo(source: Surface, width: number, height: number): Promise<Surface> {
  if (width === source.canvas.width && height === source.canvas.height) return source;
  surface(width, height); // Says "too large" before the long work.
  const { default: resize } = await import("@jsquash/resize");
  const input = pixels(source);
  release(source);
  return fromPixels(await resize(input, { width, height, method: "lanczos3", premultiply: true, linearRGB: true, fitMethod: "stretch" }));
}

function crop(source: Surface, op: OpOf<"crop">): Surface {
  const x = Math.min(Math.max(0, Math.round(op.x)), source.canvas.width - 1);
  const y = Math.min(Math.max(0, Math.round(op.y)), source.canvas.height - 1);
  const width = Math.min(Math.max(1, Math.round(op.width)), source.canvas.width - x);
  const height = Math.min(Math.max(1, Math.round(op.height)), source.canvas.height - y);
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
  const radii = op.radii.map((r) => Math.min(most, Math.max(0, op.unit === "percent" ? (r / 50) * most : r)));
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

/** Where the middle of a box goes, so that it sits at one of nine places with a margin. */
export function anchorPoint(
  anchor: Anchor, width: number, height: number, boxWidth: number, boxHeight: number, margin: number,
): [x: number, y: number] {
  const column = "lcr".indexOf(anchor[1]!);
  const row = "tmb".indexOf(anchor[0]!);
  const at = (index: number, total: number, box: number) =>
    index === 1 ? total / 2 : index === 0 ? margin + box / 2 : total - margin - box / 2;
  return [at(column, width, boxWidth), at(row, height, boxHeight)];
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
  const boxWidth = Math.abs(markWidth * Math.cos(rad)) + Math.abs(markHeight * Math.sin(rad));
  const boxHeight = Math.abs(markWidth * Math.sin(rad)) + Math.abs(markHeight * Math.cos(rad));
  ctx.save();
  ctx.globalAlpha = op.opacity / 100;
  const place = (x: number, y: number) => {
    ctx.setTransform(Math.cos(rad), Math.sin(rad), -Math.sin(rad), Math.cos(rad), x, y);
    draw();
  };
  if (op.tiled) {
    const gap = Math.max(width, height) * 0.05;
    const stepX = boxWidth + gap;
    const stepY = boxHeight + gap;
    for (let y = stepY / 2 - gap / 2, row = 0; y - boxHeight / 2 < height; y += stepY, row++) {
      for (let x = row % 2 ? 0 : stepX / 2; x - boxWidth / 2 < width; x += stepX) place(x, y);
    }
  } else {
    place(...anchorPoint(op.anchor, width, height, boxWidth, boxHeight, Math.min(width, height) * 0.03));
  }
  ctx.restore();
  bitmap?.close();
  return source;
}

export async function applyOp(image: Surface, op: Op): Promise<Surface> {
  switch (op.type) {
    case "resize": {
      const size = resizedSize(op, image.canvas.width, image.canvas.height);
      return resizeTo(image, size.width, size.height);
    }
    case "crop": return crop(image, op);
    case "rotate": return rotate(image, op);
    case "round": return round(image, op);
    case "watermark": return watermark(image, op);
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
