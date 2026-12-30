import {
  clip, concatTransformationMatrix, endPath, PDFArray, PDFNumber, popGraphicsState, pushGraphicsState, rectangle, StandardFonts,
} from "@cantoo/pdf-lib";
import { anchorPoint, leaningBox, tilePoints, type Area } from "../../lib/geometry";
import { canWrite, embedPicture, hexColor, loadPdf, name, notesOf, savePdf, SeenPage, seenPages, textPicture } from "./document";
import type { NumberStyle, PageArea, PageNumberOptions, PageResize, PdfWatermarkOptions } from "./types";

/** Draws a picture on some places, such as a signature. */
export async function stampPicture(file: Blob, picture: Blob, places: PageArea[]): Promise<Blob> {
  const doc = await loadPdf(file);
  const image = await embedPicture(doc, picture);
  for (const { page: index, x, y, width, height } of places) {
    for (const seen of seenPages(doc, [index])) {
      const size = { width: width * seen.width, height: height * seen.height };
      seen.page.drawImage(image, { ...seen.place(x * seen.width + size.width / 2, (1 - y) * seen.height - size.height / 2, size), ...size });
    }
  }
  return savePdf(doc);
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

export async function addPageNumbers(file: Blob, { pages, anchor, style, start, size, margin, color }: PageNumberOptions): Promise<Blob> {
  const doc = await loadPdf(file);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const last = start + pages.length - 1;
  seenPages(doc, pages).forEach((seen, i) => {
    const label = numberText(style, start + i, last);
    const box = { width: font.widthOfTextAtSize(label, size), height: size * CAPITAL };
    const [x, y] = anchorPoint(anchor, seen, box, margin);
    seen.page.drawText(label, { ...seen.place(x, seen.height - y, box), size, font, color: hexColor(color) });
  });
  return savePdf(doc);
}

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
  for (const seen of seenPages(doc, options.pages)) {
    const width = (seen.width * options.size) / 100;
    const size = picture ? 0 : width / font.widthOfTextAtSize(text, 1);
    const mark = { width, height: picture ? (width * picture.height) / picture.width : size * CAPITAL };
    const box = leaningBox(mark, angle);
    const points = options.tiled ? tilePoints(seen, box) : [anchorPoint(options.anchor, seen, box, Math.min(seen.width, seen.height) * 0.04)];
    for (const [x, fromTop] of points) {
      const at = seen.place(x, seen.height - fromTop, mark, angle);
      if (picture) seen.page.drawImage(picture, { ...at, ...mark, opacity });
      else seen.page.drawText(text, { ...at, size, font, color, opacity });
    }
  }
  return savePdf(doc);
}

export async function cropPages(file: Blob, area: Area, pages: number[] | null): Promise<Blob> {
  const doc = await loadPdf(file);
  for (const seen of seenPages(doc, pages)) {
    const a = seen.point(area.x * seen.width, (1 - area.y) * seen.height);
    const b = seen.point((area.x + area.width) * seen.width, (1 - area.y - area.height) * seen.height);
    seen.page.setCropBox(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y));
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
      const result = PDFArray.withContext(context);
      points.asArray().forEach((given, i) => {
        const inner = points.lookup(i);
        if (inner instanceof PDFArray) result.push(move(inner));
        else result.push(inner instanceof PDFNumber ? PDFNumber.of(inner.asNumber() * scale + (i % 2 ? y : x)) : given);
      });
      return result;
    };
    for (const note of notesOf(page)) {
      for (const key of POINT_LISTS) {
        const points = note.lookup(name(key));
        if (points instanceof PDFArray) note.set(name(key), move(points));
      }
    }
    for (const key of ["CropBox", "BleedBox", "TrimBox", "ArtBox"]) page.node.delete(name(key));
    page.setMediaBox(0, 0, w, h);
    // Set on the page itself, since a crop of the whole file may be handed down to it.
    page.setCropBox(0, 0, w, h);
  }
  return savePdf(doc);
}
