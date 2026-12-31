import {
  PDFCheckBox, PDFDropdown, PDFHexString, PDFOptionList, PDFRadioGroup, PDFString, PDFTextField, StandardFonts,
  type PDFDocument, type PDFField, type PDFFont, type PDFPage,
} from "@cantoo/pdf-lib";
import { wholeTurn } from "../../lib/geometry";
import { canWrite, embedPicture, loadPdf, name, notesOf, numberIn, savePdf, SeenPage, textPicture } from "./document";
import type { FormAnswers, FormField, PdfOutput } from "./types";

/** Which page each place of a field is on. The place itself does not always say. */
function pageFinder(doc: PDFDocument): (dict: object) => number {
  const where = new Map<object, number>();
  doc.getPages().forEach((page, i) => { for (const note of notesOf(page)) where.set(note, i); });
  return (dict) => where.get(dict) ?? -1;
}

/** "customer.first_name" says "First name" to people. */
function readable(fullName: string): string {
  const last = fullName.split(".").at(-1)!.replace(/\[\d+\]$/, "");
  const words = last.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : fullName;
}

function textIn(field: PDFTextField): string {
  try {
    return field.getText() ?? "";
  } catch {
    return ""; // Text with a style of its own, which cannot be read as plain text.
  }
}

function placesOf(field: PDFField, pages: PDFPage[], find: (dict: object) => number): FormField["places"] {
  const options = field instanceof PDFRadioGroup ? field.getOptions() : [];
  return field.acroField.getWidgets().flatMap((widget, i) => {
    const page = find(widget.dict);
    const hidden = (numberIn(widget.dict, "F") & 2) !== 0;
    if (page < 0 || hidden) return [];
    return [{ page, ...new SeenPage(pages[page]!).area(widget.getRectangle()), ...(options.length ? { option: options[i] ?? options.at(-1) } : {}) }];
  });
}

export async function readForm(file: Blob): Promise<FormField[]> {
  const doc = await loadPdf(file);
  const pages = doc.getPages();
  const find = pageFinder(doc);
  return doc.getForm().getFields().flatMap((field): FormField[] => {
    const alternative = field.acroField.dict.lookup(name("TU"));
    const given = alternative instanceof PDFString || alternative instanceof PDFHexString ? alternative.decodeText().trim() : "";
    const base = {
      name: field.getName(), label: given || readable(field.getName()), options: [] as string[], multiline: false, password: false, maxLength: null,
      required: field.isRequired(), readOnly: field.isReadOnly(), places: placesOf(field, pages, find),
    };
    if (!base.places.length) return [];
    if (field instanceof PDFTextField) {
      return [{ ...base, type: "text", value: textIn(field), multiline: field.isMultiline(), password: field.isPassword(), maxLength: field.getMaxLength() ?? null }];
    }
    if (field instanceof PDFCheckBox) return [{ ...base, type: "check", value: field.isChecked() }];
    if (field instanceof PDFDropdown) return [{ ...base, type: "choice", value: field.getSelected()[0] ?? "", options: field.getOptions() }];
    if (field instanceof PDFRadioGroup) return [{ ...base, type: "radio", value: field.getSelected() ?? "", options: field.getOptions() }];
    if (field instanceof PDFOptionList) return [{ ...base, type: "list", value: field.getSelected(), options: field.getOptions() }];
    return []; // Buttons and places for a signature.
  });
}

/** Keeps the letters as large as the form says, or 12 points when it does not, unless the text would be cut off then. */
function shrinkToFit(field: PDFTextField, text: string, font: PDFFont): void {
  const { acroField } = field;
  const holders = [acroField, ...acroField.getWidgets()].filter((holder) => holder.getDefaultAppearance());
  const look = holders.at(-1)?.getDefaultAppearance() ?? "";
  const given = Number(/([\d.]+)\s+Tf/.exec(look)?.[1] ?? 0) || 12;
  const boxes = field.acroField.getWidgets().map((widget) => widget.getRectangle());
  const fits = (size: number) => boxes.every(({ width, height }) => {
    let lines = 0;
    for (const line of text.split("\n")) {
      let used = Infinity;
      for (const word of line.split(" ")) {
        const wide = font.widthOfTextAtSize(`${word} `, size);
        if (used + wide > width - 6) {
          lines++;
          used = 0;
        }
        used += wide;
      }
    }
    return lines * font.heightAtSize(size) * 1.2 <= height - 6;
  });
  let size = given;
  while (size > 4 && !fits(size)) size -= 0.5;
  for (const holder of holders) holder.setDefaultAppearance(holder.getDefaultAppearance()!.replace(/[\d.]+(?=\s+Tf)/, String(Math.max(size, 4))));
}

/** Shows text that the fonts of PDF readers lack in a field, as a picture. The field still holds the text itself. */
async function drawText(doc: PDFDocument, field: PDFTextField, text: string): Promise<void> {
  const { context } = doc;
  const lines = text.split("\n");
  const pictures = await Promise.all(lines.map(async (line) => (line.trim() ? embedPicture(doc, await textPicture(line, "#000000")) : null)));
  const XObject = Object.fromEntries(pictures.flatMap((picture, i) => (picture ? [[`P${i}`, picture.ref]] : [])));
  for (const widget of field.acroField.getWidgets()) {
    const box = widget.getRectangle();
    // On a page that lies on its side, the field is turned so that its text is upright.
    const turn = wholeTurn(widget.getAppearanceCharacteristics()?.getRotation() ?? 0);
    const [width, height] = turn % 180 ? [box.height, box.width] : [box.width, box.height];
    const matrix = { 0: "1 0 0 1 0 0", 90: `0 1 -1 0 ${box.width} 0`, 180: `-1 0 0 -1 ${box.width} ${box.height}`, 270: `0 -1 1 0 0 ${box.height}` }[turn] ?? "1 0 0 1 0 0";
    const lineHeight = Math.min((height - 2) / lines.length, 18);
    const top = field.isMultiline() ? height - 1 : (height + lineHeight * lines.length) / 2;
    const drawn = pictures.flatMap((picture, i) => {
      if (!picture) return [];
      const scale = Math.min(lineHeight / picture.height, (width - 4) / picture.width);
      const [w, h] = [picture.width * scale, picture.height * scale];
      return [`q ${w} 0 0 ${h} 2 ${top - (i + 0.5) * lineHeight - h / 2} cm /P${i} Do Q`];
    });
    widget.setNormalAppearance(context.register(context.stream(`/Tx BMC q ${matrix} cm ${drawn.join(" ")} Q EMC`, {
      Type: "XObject", Subtype: "Form", BBox: [0, 0, box.width, box.height], Resources: { XObject },
    })));
  }
}

/** `fixed` makes the answers a part of the pages, so that they are no longer fields. */
export async function fillForm(file: Blob, answers: FormAnswers, fixed: boolean): Promise<PdfOutput> {
  const doc = await loadPdf(file);
  const form = doc.getForm();
  if (form.hasXFA()) form.deleteXFA(); // A second copy of the form, whose old answers some readers would show.
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let drawn = false;
  for (const field of form.getFields()) {
    const answer = answers[field.getName()];
    if (answer === undefined) continue;
    if (field instanceof PDFTextField) {
      const text = String(answer);
      if (text === textIn(field)) continue;
      if (canWrite(font, text.replaceAll("\n", ""))) {
        field.setText(text || undefined);
        if (field.isMultiline()) shrinkToFit(field, text, font);
        field.updateAppearances(font);
      } else {
        field.acroField.dict.set(name("V"), PDFHexString.fromText(text));
        await drawText(doc, field, text);
        drawn = true;
      }
    } else if (field instanceof PDFCheckBox) {
      if (answer) field.check();
      else field.uncheck();
    } else if (field instanceof PDFRadioGroup || field instanceof PDFDropdown) {
      if (answer) field.select(String(answer));
      else field.clear();
      if (field instanceof PDFDropdown) field.updateAppearances(font);
    } else if (field instanceof PDFOptionList && Array.isArray(answer)) {
      if (answer.length) field.select(answer);
      else field.clear();
      field.updateAppearances(font);
    }
  }
  if (fixed) form.flatten({ updateFieldAppearances: false });
  return { blob: await savePdf(doc), notes: drawn ? ["answers-fixed"] : [] };
}
