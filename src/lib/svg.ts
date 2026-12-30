import { AppError } from "./errors";
import { MIME } from "./fileType";

const length = (text: string | null): number | null => {
  const match = /^\s*([\d.]+)\s*(px|pt|pc|mm|cm|in)?\s*$/.exec(text ?? "");
  if (!match) return null;
  const units: Record<string, number> = { px: 1, pt: 4 / 3, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };
  const value = Number(match[1]) * (units[match[2] ?? "px"] ?? 1);
  return value > 0 ? value : null;
};

/** Reads an SVG as text. It is never put into the page, because it can hold scripts. */
function parse(text: string): { root: Element; width: number; height: number } {
  const root = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
  if (root.localName !== "svg") throw new AppError("damaged");
  const box = (root.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  const boxed = box.length === 4 && box[2]! > 0 && box[3]! > 0;
  const ratio = boxed ? box[2]! / box[3]! : null;
  let width = length(root.getAttribute("width"));
  let height = length(root.getAttribute("height"));
  if (width && !height) height = ratio ? width / ratio : width;
  if (height && !width) width = ratio ? height * ratio : height;
  width ??= boxed ? box[2]! : 300;
  height ??= boxed ? box[3]! : 150;
  if (!boxed) root.setAttribute("viewBox", `0 0 ${width} ${height}`);
  return { root, width, height };
}

export async function svgWidth(file: Blob): Promise<number> {
  const { width } = parse(await file.text());
  // An icon of 24 pixels is rarely wanted that small.
  return Math.round(width < 256 ? Math.max(width, 512) : width);
}

export async function drawSvg(file: Blob, width: number | null): Promise<ImageBitmap> {
  const svg = parse(await file.text());
  const w = Math.max(1, Math.round(width ?? svg.width));
  const h = Math.max(1, Math.round((w * svg.height) / svg.width));
  if (w > 16_384 || h > 16_384 || w * h > 100_000_000) throw new AppError("too-large");
  svg.root.setAttribute("width", String(w));
  svg.root.setAttribute("height", String(h));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg.root)], { type: MIME.svg }));
  try {
    const image = new Image(w, h);
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(image, 0, 0, w, h);
    return await createImageBitmap(canvas);
  } catch {
    throw new AppError("damaged");
  } finally {
    URL.revokeObjectURL(url);
  }
}
