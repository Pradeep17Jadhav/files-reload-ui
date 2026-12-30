import {
  clip, concatTransformationMatrix, degrees, EncryptedPDFError, endPath, PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber,
  popGraphicsState, pushGraphicsState, rectangle, rgb, StandardFonts, type PDFFont, type PDFImage, type PDFPage,
} from "@cantoo/pdf-lib";
import { AppError } from "../../lib/errors";
import { anchorPoint } from "../image/ops";
import { pdfBlob } from "./pages";
import type { CropArea, NumberStyle, PageNumberOptions, PageResize, PdfWatermarkOptions } from "./types";

export async function loadPdf(file: Blob): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch (error) {
    throw new AppError(error instanceof EncryptedPDFError ? "protected" : "damaged");
  }
}

export async function savePdf(doc: PDFDocument): Promise<Blob> {
  const data = await doc.save({ updateFieldAppearances: false });
  return pdfBlob(new Uint8Array(data));
}

export function hexColor(hex: string) {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** A page the way people see it. A page can be stored sideways, and can show only a part of itself. */
export class SeenPage {
  readonly turn: number;
  readonly width: number;
  readonly height: number;
  private readonly box: { x: number; y: number; width: number; height: number };

  constructor(readonly page: PDFPage) {
    this.box = page.getCropBox();
    this.turn = ((Math.round(page.getRotation().angle / 90) * 90) % 360 + 360) % 360;
    const sideways = this.turn % 180 !== 0;
    this.width = sideways ? this.box.height : this.box.width;
    this.height = sideways ? this.box.width : this.box.height;
  }

  /** From a point seen on the page, counted from the bottom left, to the one in the file. */
  point(x: number, y: number): { x: number; y: number } {
    const { box } = this;
    switch (this.turn) {
      case 90: return { x: box.x + box.width - y, y: box.y + x };
      case 180: return { x: box.x + box.width - x, y: box.y + box.height - y };
      case 270: return { x: box.x + y, y: box.y + box.height - x };
      default: return { x: box.x + x, y: box.y + y };
    }
  }

  /** Where to start drawing a box, so that its middle is at a point and it leans by an angle. */
  place(centerX: number, centerY: number, width: number, height: number, angle: number) {
    const rad = (angle * Math.PI) / 180;
    const x = centerX - (width / 2) * Math.cos(rad) + (height / 2) * Math.sin(rad);
    const y = centerY - (width / 2) * Math.sin(rad) - (height / 2) * Math.cos(rad);
    return { ...this.point(x, y), rotate: degrees(angle + this.turn) };
  }
}

function numberText(style: NumberStyle, n: number, total: number): string {
  switch (style) {
    case "n": return `${n}`;
    case "page-n": return `Page ${n}`;
    case "n-of-total": return `${n} / ${total}`;
    case "page-n-of-total": return `Page ${n} of ${total}`;
  }
}

/** Height of a capital in Helvetica, as a part of the letter size. */
const CAPITAL = 0.72;

export async function addPageNumbers(file: Blob, options: PageNumberOptions): Promise<Blob> {
  const doc = await loadPdf(file);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const color = hexColor(options.color);
  const pages = doc.getPages();
  const last = options.start + options.pages.length - 1;
  options.pages.forEach((index, i) => {
    const page = pages[index];
    if (!page) return;
    const seen = new SeenPage(page);
    const label = numberText(options.style, options.start + i, last);
    const width = font.widthOfTextAtSize(label, options.size);
    const height = options.size * CAPITAL;
    const [x, y] = anchorPoint(options.anchor, seen.width, seen.height, width, height, options.margin);
    page.drawText(label, { ...seen.place(x, seen.height - y, width, height, 0), size: options.size, font, color });
  });
  return savePdf(doc);
}

/** For letters that the fonts inside every PDF reader lack, such as Hindi or emoji: a sharp picture of the text. */
async function textPicture(text: string, color: string): Promise<Blob> {
  const px = 200;
  const font = `600 ${px}px system-ui, "Segoe UI", Roboto, "Noto Sans", sans-serif`;
  const measure = new OffscreenCanvas(1, 1).getContext("2d")!;
  measure.font = font;
  const size = measure.measureText(text);
  const canvas = new OffscreenCanvas(Math.min(8000, Math.ceil(size.width) + 20), px * 1.5);
  const ctx = canvas.getContext("2d")!;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width);
  return canvas.convertToBlob({ type: "image/png" });
}

async function embedPicture(doc: PDFDocument, blob: Blob): Promise<PDFImage> {
  const data = new Uint8Array(await blob.arrayBuffer());
  if (data[0] === 0xff && data[1] === 0xd8) return doc.embedJpg(data);
  if (data[0] === 0x89) return doc.embedPng(data);
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return doc.embedPng(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
}

/** Asks for the letters by hand: the library quietly leaves out the ones it cannot write. */
const canWrite = (font: PDFFont, text: string) => {
  const known = new Set(font.getCharacterSet());
  return [...text].every((letter) => known.has(letter.codePointAt(0)!));
};

export async function addWatermark(file: Blob, options: PdfWatermarkOptions): Promise<Blob> {
  const doc = await loadPdf(file);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const text = options.text.trim();
  const picture = options.image
    ? await embedPicture(doc, options.image)
    : canWrite(font, text) ? null : await embedPicture(doc, await textPicture(text, options.color));
  const color = hexColor(options.color);
  const opacity = options.opacity / 100;
  const angle = -options.angle;
  const rad = (angle * Math.PI) / 180;
  const pages = doc.getPages();
  for (const index of options.pages ?? pages.keys()) {
    const page = pages[index];
    if (!page) continue;
    const seen = new SeenPage(page);
    const width = (seen.width * options.size) / 100;
    const size = picture ? 0 : width / font.widthOfTextAtSize(text, 1);
    const height = picture ? (width * picture.height) / picture.width : size * CAPITAL;
    const boxWidth = Math.abs(width * Math.cos(rad)) + Math.abs(height * Math.sin(rad));
    const boxHeight = Math.abs(width * Math.sin(rad)) + Math.abs(height * Math.cos(rad));
    const draw = (x: number, yFromTop: number) => {
      const at = seen.place(x, seen.height - yFromTop, width, height, angle);
      if (picture) page.drawImage(picture, { ...at, width, height, opacity });
      else page.drawText(text, { ...at, size, font, color, opacity });
    };
    if (options.tiled) {
      const gap = Math.max(seen.width, seen.height) * 0.05;
      for (let y = boxHeight / 2, row = 0; y - boxHeight / 2 < seen.height; y += boxHeight + gap, row++) {
        for (let x = row % 2 ? 0 : boxWidth / 2 + gap / 2; x - boxWidth / 2 < seen.width; x += boxWidth + gap) draw(x, y);
      }
    } else {
      draw(...anchorPoint(options.anchor, seen.width, seen.height, boxWidth, boxHeight, Math.min(seen.width, seen.height) * 0.04));
    }
  }
  return savePdf(doc);
}

export async function cropPages(file: Blob, area: CropArea, pages: number[] | null): Promise<Blob> {
  const doc = await loadPdf(file);
  const all = doc.getPages();
  for (const index of pages ?? all.keys()) {
    const page = all[index];
    if (!page) continue;
    const seen = new SeenPage(page);
    const a = seen.point(area.x * seen.width, (1 - area.y) * seen.height);
    const b = seen.point((area.x + area.width) * seen.width, (1 - area.y - area.height) * seen.height);
    page.setCropBox(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  }
  return savePdf(doc);
}

/** Entries of a link, note or form field that hold points on the page. */
const POINT_LISTS = ["Rect", "QuadPoints", "Vertices", "L", "CL", "InkList"];

/** Gives pages a new size. What is on them is made larger or smaller to fit, in the middle and in proportion. */
export async function resizePages(file: Blob, resize: PageResize[]): Promise<Blob> {
  const doc = await loadPdf(file);
  const all = doc.getPages();
  const { context } = doc;
  for (const { page: index, width, height } of resize) {
    const page = all[index];
    if (!page) continue;
    const { turn } = new SeenPage(page);
    const box = page.getCropBox();
    const [w, h] = turn % 180 ? [height, width] : [width, height];
    const scale = Math.min(w / box.width, h / box.height);
    const x = (w - box.width * scale) / 2 - box.x * scale;
    const y = (h - box.height * scale) / 2 - box.y * scale;
    page.node.normalize();
    // The clip keeps what was outside the page before from showing up in the new margins.
    page.node.wrapContentStreams(
      context.register(context.contentStream([
        pushGraphicsState(), concatTransformationMatrix(scale, 0, 0, scale, x, y), rectangle(box.x, box.y, box.width, box.height), clip(), endPath(),
      ])),
      context.register(context.contentStream([popGraphicsState()])),
    );
    const move = (points: PDFArray): PDFArray => {
      const moved = points.asArray().map((_, i) => {
        const inner = points.lookup(i);
        if (inner instanceof PDFArray) return move(inner);
        return inner instanceof PDFNumber ? PDFNumber.of(inner.asNumber() * scale + (i % 2 ? y : x)) : points.get(i);
      });
      const result = PDFArray.withContext(context);
      for (const item of moved) result.push(item);
      return result;
    };
    const notes = page.node.Annots();
    for (let i = 0; i < (notes?.size() ?? 0); i++) {
      const note = notes!.lookup(i);
      if (!(note instanceof PDFDict)) continue;
      for (const name of POINT_LISTS) {
        const points = note.lookup(PDFName.of(name));
        if (points instanceof PDFArray) note.set(PDFName.of(name), move(points));
      }
    }
    for (const name of ["CropBox", "BleedBox", "TrimBox", "ArtBox"]) page.node.delete(PDFName.of(name));
    page.setMediaBox(0, 0, w, h);
    // Set on the page itself, since a crop of the whole file may be handed down to it.
    page.setCropBox(0, 0, w, h);
  }
  return savePdf(doc);
}
