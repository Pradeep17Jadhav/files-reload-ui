import { PDFHexString, rgb, StandardFonts, type PDFField, type PDFWidgetAnnotation } from "@cantoo/pdf-lib";
import { loadPdf, name, savePdf, seenPages } from "./document";
import type { NewField } from "./types";

/** Puts fields on the pages, beside those that are there already. */
export async function createForm(file: Blob, fields: readonly NewField[]): Promise<Blob> {
  const doc = await loadPdf(file);
  const form = doc.getForm();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const used = new Set(form.getFields().map((field) => field.getName()));
  /** A dot would mean a group of fields, and two fields of one name would share their answer. */
  const freeName = (wanted: string) => {
    const base = wanted.replaceAll(".", " ").trim() || "Field";
    let free = base;
    for (let n = 2; used.has(free); n++) free = `${base} (${n})`;
    used.add(free);
    return free;
  };
  for (const { type, name: label, options, required, page, ...area } of fields) {
    const [seen] = seenPages(doc, [page]);
    if (!seen) continue;
    const a = seen.point(area.x * seen.width, (1 - area.y) * seen.height);
    const b = seen.point((area.x + area.width) * seen.width, (1 - area.y - area.height) * seen.height);
    const place = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
    const look = { ...place, borderWidth: 1, borderColor: rgb(0.45, 0.5, 0.48), backgroundColor: rgb(1, 1, 1), textColor: rgb(0, 0, 0) };
    /** On a page that lies on its side, the field is turned so that what people type is upright. */
    const finish = (field: PDFField & { acroField: { getWidgets(): PDFWidgetAnnotation[] } }, draw: () => void) => {
      if (required) field.enableRequired();
      field.acroField.dict.set(name("TU"), PDFHexString.fromText(label.trim() || field.getName()));
      for (const widget of field.acroField.getWidgets()) {
        widget.setRectangle(place);
        widget.getOrCreateAppearanceCharacteristics().setRotation(seen.turn);
      }
      draw();
    };
    if (type === "check") {
      const field = form.createCheckBox(freeName(label));
      field.addToPage(seen.page, look);
      finish(field, () => field.updateAppearances());
    } else if (type === "choice") {
      const field = form.createDropdown(freeName(label));
      field.addOptions(options);
      field.addToPage(seen.page, { ...look, font });
      field.setFontSize(Math.min(12, area.height * seen.height * 0.6));
      finish(field, () => field.updateAppearances(font));
    } else {
      const field = form.createTextField(freeName(label));
      if (type === "long") field.enableMultiline();
      field.addToPage(seen.page, { ...look, font });
      field.setFontSize(type === "long" ? 11 : Math.min(12, area.height * seen.height * 0.6));
      finish(field, () => field.updateAppearances(font));
    }
  }
  return savePdf(doc);
}
