import { PDFArray, PDFDict, PDFHexString, PDFName, PDFString, type PDFDocument, type PDFImage } from "@cantoo/pdf-lib";
import { AppError } from "../../lib/errors";
import { fromPixels, pixels, release } from "../image/canvas";
import { encode } from "../image/encode";
import { loadPdf, name, notesOf, savePdf, SeenPage } from "./document";
import { tidy } from "./pages";
import { PdfiumDocument } from "./pdfium";
import type { PageArea, PageSize } from "./types";

const DPI = 200;
const MAX_PIXELS = 40_000_000;

/** Things about the whole file that can repeat words of a page: bookmarks, form answers, attachments, the text for screen readers. */
const TELLING = [
  "Names", "Dests", "Outlines", "StructTreeRoot", "MarkInfo", "Metadata", "AcroForm", "AF", "PieceInfo", "Threads", "OpenAction", "AA",
  "Collection", "Perms", "DSS", "SpiderInfo", "Legal",
];
const TELLING_ON_PAGE = ["Metadata", "PieceInfo", "Thumb", "B", "AA", "AF", "StructParents", "LastModified"];

function forget(doc: PDFDocument): void {
  for (const key of TELLING) doc.catalog.delete(name(key));
  delete doc.context.trailerInfo.Info;
  for (const { node } of doc.getPages()) {
    for (const key of TELLING_ON_PAGE) node.delete(name(key));
    const notes = node.Annots();
    for (let i = (notes?.size() ?? 0) - 1; i >= 0; i--) {
      const note = notes!.lookup(i);
      const type = note instanceof PDFDict ? note.lookup(name("Subtype")) : undefined;
      if (!(note instanceof PDFDict) || type === name("FileAttachment")) notes!.remove(i);
      // A form field leads to its other places, which can be on a page with something hidden.
      else if (type === name("Widget")) note.delete(name("Parent"));
      if (note instanceof PDFDict) note.delete(name("AF"));
    }
  }
}

/** Places of some words that are not part of the page itself: answers in a form, comments and notes. */
export async function findInNotes(file: Blob, text: string): Promise<PageArea[]> {
  const wanted = text.toLowerCase();
  const says = (value: unknown): boolean => {
    if (value instanceof PDFString || value instanceof PDFHexString) return value.decodeText().toLowerCase().includes(wanted);
    if (value instanceof PDFName) return value.decodeText().toLowerCase().includes(wanted);
    return value instanceof PDFArray && value.asArray().some((_, i) => says(value.lookup(i)));
  };
  return (await loadPdf(file)).getPages().flatMap((page, index) => {
    const seen = new SeenPage(page);
    return notesOf(page).flatMap((note) => {
      const box = note.lookup(name("Rect"));
      const parent = note.lookup(name("Parent"));
      const told = ["V", "Contents", "RC"].some((key) => says(note.lookup(name(key)))) || (parent instanceof PDFDict && says(parent.lookup(name("V"))));
      return told && box instanceof PDFArray ? [{ page: index, ...seen.area(box.asRectangle()) }] : [];
    });
  });
}

/** A page as a picture, with black boxes in it. */
async function covered(doc: PDFDocument, shown: PdfiumDocument, index: number, size: PageSize, areas: PageArea[]): Promise<PDFImage> {
  const picture = fromPixels(shown.renderAt(index, size, DPI, MAX_PIXELS).image);
  const { ctx, canvas } = picture;
  ctx.fillStyle = "#000";
  for (const area of areas) {
    // Outwards to whole pixels, so that no edge of a letter shines through.
    const x = Math.floor(area.x * canvas.width);
    const y = Math.floor(area.y * canvas.height);
    ctx.fillRect(x, y, Math.ceil((area.x + area.width) * canvas.width) - x, Math.ceil((area.y + area.height) * canvas.height) - y);
  }
  const data = pixels(picture);
  const jpg = await encode(picture, data, "jpg", { quality: 100 });
  const png = await encode(picture, data, "png", { quality: 100, small: false });
  release(picture);
  // Text is smaller and sharper as PNG, and photos are much smaller as JPG.
  return png.size < jpg.size * 1.5 ? doc.embedPng(await png.arrayBuffer()) : doc.embedJpg(await jpg.arrayBuffer());
}

/**
 * Really removes what lies under the areas. Each page with one becomes a picture of itself with black boxes in it, in the
 * place of the page before, so nothing in the file leads to the old text any more, and a last pass throws it out.
 */
export async function redactPdf(file: Blob, areas: PageArea[], progress: (value: number) => void): Promise<Blob> {
  const doc = await loadPdf(file);
  forget(doc);
  const pages = doc.getPages();
  const touched = [...new Set(areas.map(({ page }) => page))].filter((page) => pages[page]);
  if (!touched.length) throw new AppError("no-pages");
  await PdfiumDocument.use(file, async (shown) => {
    const sizes = shown.sizes();
    for (const [done, index] of touched.entries()) {
      const { width, height } = sizes[index]!;
      const image = await covered(doc, shown, index, { width, height }, areas.filter((area) => area.page === index));
      const page = pages[index]!;
      for (const key of page.node.keys()) if (key !== name("Type") && key !== name("Parent")) page.node.delete(key);
      page.node.set(name("Resources"), doc.context.obj({}));
      page.node.set(name("Rotate"), doc.context.obj(0));
      page.setMediaBox(0, 0, width, height);
      page.setCropBox(0, 0, width, height);
      page.drawImage(image, { x: 0, y: 0, width, height });
      progress((done + 1) / touched.length);
    }
  });
  return tidy(await savePdf(doc));
}
