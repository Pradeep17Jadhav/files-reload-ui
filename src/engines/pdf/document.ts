import {
  degrees, EncryptedPDFError, PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, rgb,
  type PDFFont, type PDFImage, type PDFObject, type PDFPage,
} from "@cantoo/pdf-lib";
import { bytesOf, pdfBlob } from "../../lib/blobs";
import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { areaBetween, radians, wholeTurn, type Area, type Size, type Spot } from "../../lib/geometry";
import { SYSTEM_FONT } from "../fonts";

/** What every job needs that reads or changes the inside of a PDF. */

export const name = PDFName.of;

export async function loadPdf(file: Blob): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch (error) {
    throw new AppError(error instanceof EncryptedPDFError ? "protected" : "damaged");
  }
}

export async function savePdf(doc: PDFDocument): Promise<Blob> {
  return pdfBlob(new Uint8Array(await doc.save({ updateFieldAppearances: false })));
}

/** A number in a dictionary, or something else when there is none. */
export function numberIn(dict: PDFObject | undefined, key: string, otherwise = 0): number {
  const value = dict instanceof PDFDict ? dict.lookup(name(key)) : undefined;
  return value instanceof PDFNumber ? value.asNumber() : otherwise;
}

/** Links, comments and form fields of a page. */
export function notesOf(page: PDFPage): PDFDict[] {
  const notes = page.node.Annots();
  return (notes?.asArray() ?? []).flatMap((_, i) => {
    const note = notes!.lookup(i);
    return note instanceof PDFDict ? [note] : [];
  });
}

/** How a stream is packed, when that is done in only one way. */
export function filterOf(dict: PDFDict): string | null {
  const filter = dict.lookup(name("Filter"));
  const only = filter instanceof PDFArray ? (filter.size() === 1 ? filter.lookup(0) : undefined) : filter;
  return only instanceof PDFName ? only.asString() : null;
}

/** Every picture that a page uses, also inside of other drawings. The same one can come up on several pages. */
export function* picturesOn(doc: PDFDocument, page: PDFPage): Generator<{ ref: PDFRef; stream: PDFRawStream }> {
  const seen = new Set<PDFObject>();
  const waiting: (PDFObject | undefined)[] = [page.node.Resources()];
  for (let resources; waiting.length; ) {
    resources = waiting.shift();
    const objects = resources instanceof PDFDict ? resources.lookup(name("XObject")) : undefined;
    if (!(objects instanceof PDFDict) || seen.has(objects)) continue;
    seen.add(objects);
    for (const [, ref] of objects.entries()) {
      const stream = doc.context.lookup(ref);
      if (!(ref instanceof PDFRef) || !(stream instanceof PDFRawStream)) continue;
      const kind = stream.dict.lookup(name("Subtype"));
      if (kind === name("Form")) waiting.push(stream.dict.lookup(name("Resources")));
      else if (kind === name("Image")) yield { ref, stream };
    }
  }
}

export function hexColor(hex: string) {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export async function embedPicture(doc: PDFDocument, blob: Blob): Promise<PDFImage> {
  const data = await bytesOf(blob);
  if (data[0] === 0xff && data[1] === 0xd8) return doc.embedJpg(data);
  if (data[0] === 0x89) return doc.embedPng(data);
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return doc.embedPng(await (await canvas.convertToBlob({ type: MIME.png })).arrayBuffer());
}

/** Asks for the letters by hand: the library quietly leaves out the ones it cannot write. */
export const canWrite = (font: PDFFont, text: string): boolean => {
  const known = new Set(font.getCharacterSet());
  return [...text].every((letter) => known.has(letter.codePointAt(0)!));
};

/** For letters that the fonts inside every PDF reader lack, such as Hindi or emoji: a sharp picture of the text. */
export async function textPicture(text: string, color: string): Promise<Blob> {
  const px = 200;
  const font = `600 ${px}px ${SYSTEM_FONT}`;
  const measure = new OffscreenCanvas(1, 1).getContext("2d")!;
  measure.font = font;
  const canvas = new OffscreenCanvas(Math.min(8000, Math.ceil(measure.measureText(text).width) + 20), px * 1.5);
  const ctx = canvas.getContext("2d")!;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width);
  return canvas.convertToBlob({ type: MIME.png });
}

/** A page the way people see it. A page can be stored sideways, and can show only a part of itself. */
export class SeenPage implements Size {
  readonly turn: number;
  readonly width: number;
  readonly height: number;
  private readonly box: Area;

  constructor(readonly page: PDFPage) {
    this.box = page.getCropBox();
    this.turn = wholeTurn(Math.round(page.getRotation().angle / 90) * 90);
    const sideways = this.turn % 180 !== 0;
    this.width = sideways ? this.box.height : this.box.width;
    this.height = sideways ? this.box.width : this.box.height;
  }

  /** From a point seen on the page, counted from the bottom left, to the one in the file. */
  point(x: number, y: number): Spot {
    const { box } = this;
    switch (this.turn) {
      case 90: return { x: box.x + box.width - y, y: box.y + x };
      case 180: return { x: box.x + box.width - x, y: box.y + box.height - y };
      case 270: return { x: box.x + y, y: box.y + box.height - x };
      default: return { x: box.x + x, y: box.y + y };
    }
  }

  /** From a box in the file to its place on the page as it is seen. */
  area(rect: Area): Area {
    const { box, turn } = this;
    const seen = (x: number, y: number): Spot => {
      const [right, up] = [x - box.x, y - box.y];
      switch (turn) {
        case 90: return { x: up, y: box.width - right };
        case 180: return { x: box.width - right, y: box.height - up };
        case 270: return { x: box.height - up, y: right };
        default: return { x: right, y: up };
      }
    };
    const { x, y, width, height } = areaBetween(seen(rect.x, rect.y), seen(rect.x + rect.width, rect.y + rect.height));
    return { x: x / this.width, y: 1 - (y + height) / this.height, width: width / this.width, height: height / this.height };
  }

  /** The other way round: from a place on the page as it is seen to its box in the file. */
  boxOf({ x, y, width, height }: Area): Area {
    return areaBetween(
      this.point(x * this.width, (1 - y) * this.height),
      this.point((x + width) * this.width, (1 - y - height) * this.height),
    );
  }

  /** Where to start drawing a box, so that its middle is at a point and it leans by an angle. */
  place(centerX: number, centerY: number, { width, height }: Size, angle = 0) {
    const rad = radians(angle);
    const x = centerX - (width / 2) * Math.cos(rad) + (height / 2) * Math.sin(rad);
    const y = centerY - (width / 2) * Math.sin(rad) - (height / 2) * Math.cos(rad);
    return { ...this.point(x, y), rotate: degrees(angle + this.turn) };
  }
}

/** The pages with these numbers, or all of them, the way they are seen. Numbers that do not exist are left out. */
export const seenPages = (doc: PDFDocument, numbers: readonly number[] | null): SeenPage[] => {
  const pages = doc.getPages();
  return (numbers ?? [...pages.keys()]).flatMap((index) => (pages[index] ? [new SeenPage(pages[index])] : []));
};
