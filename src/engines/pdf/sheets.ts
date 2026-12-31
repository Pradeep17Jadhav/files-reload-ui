import { degrees, PDFDocument, rgb, type PDFEmbeddedPage } from "@cantoo/pdf-lib";
import type { Size } from "../../lib/geometry";
import { sheetGrid, sheetPlan, type SheetLayout } from "../../lib/sheets";
import { loadPdf, savePdf, seenPages, type SeenPage } from "./document";

/** Puts several pages on each sheet. They are drawn as they are, so their text stays text. */
export async function pagesOnSheets(file: Blob, paper: Size, layout: SheetLayout, progress: (value: number) => void): Promise<Blob> {
  const doc = await loadPdf(file);
  try {
    // Answers in a form are not a part of the page until then.
    const form = doc.getForm();
    if (form.getFields().length) form.flatten();
  } catch {
    // A form that cannot be read is left out.
  }
  const out = await PDFDocument.create();
  const pages = seenPages(doc, null);
  const cards = new Map<number, PDFEmbeddedPage>();
  const { sheet, columns, cell } = sheetGrid(paper, pages[0]!, layout);
  const plan = sheetPlan(pages.length, layout.count, layout.order);
  for (const [i, places] of plan.entries()) {
    const page = out.addPage([sheet.width, sheet.height]);
    for (const [place, number] of places.entries()) {
      if (number === null) continue;
      const seen = pages[number]!;
      const left = layout.margin + (place % columns) * (cell.width + layout.gap);
      const bottom = sheet.height - layout.margin - Math.floor(place / columns) * (cell.height + layout.gap) - cell.height;
      const scale = Math.min(cell.width / seen.width, cell.height / seen.height);
      const [width, height] = [seen.width * scale, seen.height * scale];
      const [x, y] = [left + (cell.width - width) / 2, bottom + (cell.height - height) / 2];
      // A page without anything on it cannot be drawn on another one.
      if (seen.page.node.Contents()) {
        const card = cards.get(number) ?? await embed(out, seen);
        cards.set(number, card);
        page.drawPage(card, { ...turnedPlace(seen.turn, x, y, width, height), xScale: scale, yScale: scale });
      }
      if (layout.lines) page.drawRectangle({ x, y, width, height, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
    }
    progress((i + 1) / plan.length);
  }
  return savePdf(out);
}

function embed(out: PDFDocument, { page }: SeenPage): Promise<PDFEmbeddedPage> {
  const { x, y, width, height } = page.getCropBox();
  return out.embedPage(page, { left: x, bottom: y, right: x + width, top: y + height });
}

/** Where a page starts that is stored sideways, so that it is seen upright in its place. */
function turnedPlace(turn: number, x: number, y: number, width: number, height: number) {
  switch (turn) {
    case 90: return { x, y: y + height, rotate: degrees(-90) };
    case 180: return { x: x + width, y: y + height, rotate: degrees(180) };
    case 270: return { x: x + width, y, rotate: degrees(90) };
    default: return { x, y };
  }
}
