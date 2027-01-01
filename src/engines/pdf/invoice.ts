import { PDFDocument, StandardFonts, type PDFFont, type PDFImage } from "@cantoo/pdf-lib";
import { isTaxed, STATES, sumsOf, type Invoice, type InvoiceKind, type Party, type StateCode } from "../../lib/invoice";
import { inWords, plainNumber, rupees, type NumberWords } from "../../lib/rupees";
import { SYSTEM_FONT } from "../fonts";
import { embedPicture, hexColor, savePdf } from "./document";

/** Every word on an invoice. */
export interface InvoiceWords {
  titles: Record<InvoiceKind, string>;
  numbers: NumberWords;
  number: string; date: string; due: string; place: string; reverse: string; yes: string; no: string; gstin: string; state: string; code: string; from: string; to: string; receivedFrom: string; delivery: string;
  item: string; hsn: string; quantity: string; price: string; discount: string; taxable: string; amount: string; rate: string;
  cgst: string; sgst: string; utgst: string; igst: string; tax: string; before: string; rounding: string; total: string; received: string; byBuyer: string;
  rupees: string; paise: string; only: string; payment: string; method: string; notes: string; sign: string; signer: string;
  page(n: number, total: number): string;
}

/** What is drawn, in points from the upper left corner. `y` of a text is the line it stands on. */
export type Ink =
  | { kind: "text"; x: number; y: number; text: string; size: number; bold: boolean; color: string; width: number; /** The letters that every PDF reader has do not have this. */ picture: boolean }
  | { kind: "line"; x: number; y: number; width: number; color: string }
  | { kind: "box"; x: number; y: number; width: number; height: number; color: string }
  | { kind: "logo"; x: number; y: number; width: number; height: number };
export interface DrawnInvoice {
  blob: Blob;
  pages: Ink[][];
  /** Some words are pictures. */
  pictures: boolean;
}

const PAPER = { width: 595.28, height: 841.89, edge: 40 };
const WIDTH = PAPER.width - PAPER.edge * 2;
const RIGHT = PAPER.width - PAPER.edge;
const BOTTOM = PAPER.height - 50;
const [DARK, GREY, RULE, SHADE] = ["#1a1a1a", "#5c5c5c", "#c9c9c9", "#f0f0f0"];
const SIZE = 9;
const LEADING = 12.5;
/** How sharp words are that have to be pictures, in pixels for each point. */
const SHARP = 8;

interface Look { size?: number; bold?: boolean; color?: string; align?: "start" | "end" }

/** Measures and collects what is drawn. */
class Sheet {
  readonly pages: Ink[][] = [[]];
  y = PAPER.edge;
  private readonly known: Set<number>;
  private readonly pen = new OffscreenCanvas(1, 1).getContext("2d")!;
  constructor(private readonly font: PDFFont, private readonly bold: PDFFont) { this.known = new Set(font.getCharacterSet()); }

  private writes(text: string): boolean { return [...text].every((letter) => this.known.has(letter.codePointAt(0)!)); }
  private width(text: string, size: number, bold: boolean): number {
    if (this.writes(text)) return (bold ? this.bold : this.font).widthOfTextAtSize(text, size);
    this.pen.font = pictureFont(size * SHARP, bold);
    return this.pen.measureText(text).width / SHARP;
  }
  /** Parts that are written, and those that have to be pictures. A rupee sign does not make its number one. */
  private runs(text: string): string[] {
    const runs: string[] = [];
    for (const part of text.split(/(₹)|(?<= )/).filter(Boolean)) {
      const last = runs.at(-1);
      if (last !== undefined && last !== "₹" && part !== "₹" && this.writes(last) === this.writes(part)) runs[runs.length - 1] += part;
      else runs.push(part);
    }
    return runs;
  }
  measure(text: string, size = SIZE, bold = false): number { return this.runs(text).reduce((sum, run) => sum + this.width(run, size, bold), 0); }
  /** Lines that fit, also where a word is longer than one. */
  wrap(text: string, width: number, size = SIZE, bold = false): string[] {
    return text.split("\n").flatMap((paragraph) => {
      const lines = [""];
      for (const word of paragraph.trim().split(/(?<=\s)/)) {
        if (this.measure((lines.at(-1)! + word).trimEnd(), size, bold) <= width) { lines[lines.length - 1] += word; continue; }
        if (lines.at(-1)) lines.push("");
        if (this.measure(word.trimEnd(), size, bold) <= width) { lines[lines.length - 1] = word; continue; }
        // Whole letters with their signs, which several code points can make together.
        for (const { segment } of new Intl.Segmenter().segment(word)) {
          if (this.measure(lines.at(-1)! + segment, size, bold) > width) lines.push("");
          lines[lines.length - 1] += segment;
        }
      }
      return lines.map((line) => line.trimEnd());
    });
  }
  text(text: string, x: number, y: number, { size = SIZE, bold = false, color = DARK, align = "start" }: Look = {}): void {
    let at = align === "end" ? x - this.measure(text, size, bold) : x;
    for (const run of this.runs(text)) {
      const width = this.width(run, size, bold);
      if (run.trim()) this.pages.at(-1)!.push({ kind: "text", x: at, y, text: run, size, bold, color, width, picture: !this.writes(run) });
      at += width;
    }
  }
  rule(y = this.y, x = PAPER.edge, width = WIDTH): void { this.pages.at(-1)!.push({ kind: "line", x, y, width, color: RULE }); }
  add(ink: Ink): void { this.pages.at(-1)!.push(ink); }
  newPage(): void { this.pages.push([]); this.y = PAPER.edge; }
  /** Begins a new page when this does not fit any more. */
  need(height: number): boolean {
    if (this.y + height <= BOTTOM) return false;
    this.newPage();
    return true;
  }
}

const pictureFont = (px: number, bold: boolean) => `${bold ? 700 : 400} ${px}px ${SYSTEM_FONT}`;
const dated = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** Only the texts are made here, as the device writes them, so that every script has its right shapes. */
async function wordPicture(text: string, size: number, bold: boolean, color: string): Promise<Blob> {
  const px = size * SHARP;
  const canvas = new OffscreenCanvas(1, 1);
  const pen = canvas.getContext("2d")!;
  pen.font = pictureFont(px, bold);
  [canvas.width, canvas.height] = [Math.max(1, Math.ceil(pen.measureText(text).width)), Math.ceil(px * 1.7)];
  pen.font = pictureFont(px, bold);
  pen.fillStyle = color;
  pen.fillText(text, 0, px * 1.15);
  return canvas.convertToBlob({ type: "image/png" });
}

export async function drawInvoice(invoice: Invoice, words: InvoiceWords, logo: Blob | null): Promise<DrawnInvoice> {
  const doc = await PDFDocument.create();
  const [font, bold] = [await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold)];
  const picture = logo && await embedPicture(doc, logo);
  const sheet = new Sheet(font, bold);
  layOut(sheet, invoice, words, picture);
  sheet.pages.forEach((_, i) => { if (sheet.pages.length > 1) sheet.pages[i]!.push({ kind: "text", x: RIGHT - font.widthOfTextAtSize(words.page(i + 1, sheet.pages.length), 8), y: PAPER.height - 28, text: words.page(i + 1, sheet.pages.length), size: 8, bold: false, color: GREY, width: 0, picture: false }); });

  const made = new Map<string, PDFImage>();
  for (const inks of sheet.pages) {
    const page = doc.addPage([PAPER.width, PAPER.height]);
    for (const ink of inks) {
      const y = PAPER.height - ink.y;
      if (ink.kind === "line") page.drawLine({ start: { x: ink.x, y }, end: { x: ink.x + ink.width, y }, thickness: 0.6, color: hexColor(ink.color) });
      else if (ink.kind === "box") page.drawRectangle({ x: ink.x, y: y - ink.height, width: ink.width, height: ink.height, color: hexColor(ink.color) });
      else if (ink.kind === "logo") page.drawImage(picture!, { x: ink.x, y: y - ink.height, width: ink.width, height: ink.height });
      else if (!ink.picture) page.drawText(ink.text, { x: ink.x, y, size: ink.size, font: ink.bold ? bold : font, color: hexColor(ink.color) });
      else {
        const key = `${ink.size} ${ink.bold} ${ink.color} ${ink.text}`;
        if (!made.has(key)) made.set(key, await embedPicture(doc, await wordPicture(ink.text, ink.size, ink.bold, ink.color)));
        const image = made.get(key)!;
        page.drawImage(image, { x: ink.x, y: y - (image.height / SHARP - ink.size * 1.15), width: image.width / SHARP, height: image.height / SHARP });
      }
    }
  }
  doc.setTitle(`${words.titles[invoice.kind]} ${invoice.number}`.trim());
  // A rupee sign alone is nothing that anybody would want to copy.
  return { blob: await savePdf(doc), pages: sheet.pages, pictures: sheet.pages.flat().some((ink) => ink.kind === "text" && ink.picture && ink.text !== "₹") };
}

function layOut(sheet: Sheet, invoice: Invoice, words: InvoiceWords, logo: PDFImage | null): void {
  const taxed = isTaxed(invoice);
  const receipt = invoice.kind === "receipt";
  const sums = sumsOf(invoice);
  const registered = taxed || invoice.kind === "supply";
  const half = WIDTH / 2 - 10;
  const middle = PAPER.edge + WIDTH / 2 + 10;
  const stateName = (code: StateCode | "") => (code ? `${STATES[code]} (${words.code} ${code})` : "");

  // Who it is from, beside what it is.
  let left = sheet.y;
  if (logo) {
    const scale = Math.min(150 / logo.width, 54 / logo.height);
    sheet.add({ kind: "logo", x: PAPER.edge, y: left, width: logo.width * scale, height: logo.height * scale });
    left += logo.height * scale + 8;
  }
  const party = (who: Party, x: number, y: number, width: number, large: boolean): number => {
    const size = large ? 13 : 10;
    for (const line of sheet.wrap(who.name || " ", width, size, true)) { sheet.text(line, x, y + size, { size, bold: true }); y += size * 1.25; }
    y += 2;
    const details = [who.address, who.state && `${words.state}: ${stateName(who.state)}`, registered && who.gstin && `${words.gstin}: ${who.gstin}`, who.contact];
    for (const line of details.flatMap((each) => (each ? sheet.wrap(each.trim(), width) : []))) { sheet.text(line, x, y + SIZE); y += LEADING; }
    return y;
  };
  left = party(invoice.seller, PAPER.edge, left, half, true);
  let right = sheet.y;
  sheet.text(words.titles[invoice.kind], RIGHT, right + 17, { size: 18, bold: true, align: "end" });
  right += 26;
  if (invoice.copy) { sheet.text(invoice.copy, RIGHT, right + 6, { size: 8, color: GREY, align: "end" }); right += 13; }
  right += 4;
  const facts: [string, string][] = [
    [words.number, invoice.number], [words.date, invoice.date ? dated(invoice.date) : ""], [words.due, invoice.due && !receipt ? dated(invoice.due) : ""],
    [words.method, receipt ? invoice.method : ""], [words.place, taxed ? stateName(sums.place) : ""], [words.reverse, taxed ? (invoice.reverse ? words.yes : words.no) : ""],
  ];
  for (const [label, value] of facts.filter(([, each]) => each)) {
    const lines = sheet.wrap(value, 150);
    sheet.text(label, RIGHT - 160, right + SIZE, { color: GREY, align: "end" });
    for (const line of lines) { sheet.text(line, RIGHT, right + SIZE, { align: "end" }); right += LEADING; }
  }
  sheet.y = Math.max(left, right) + 10;
  sheet.rule();
  sheet.y += 14;

  // Who it is for.
  const top = sheet.y;
  sheet.text(receipt ? words.receivedFrom : words.to, PAPER.edge, top, { size: 8, color: GREY });
  left = party(invoice.buyer, PAPER.edge, top + 4, half, false);
  right = top + 4;
  if (invoice.delivery.trim()) {
    sheet.text(words.delivery, middle, top, { size: 8, color: GREY });
    right += 2;
    for (const line of sheet.wrap(invoice.delivery.trim(), half)) { sheet.text(line, middle, right + SIZE); right += LEADING; }
  }
  sheet.y = Math.max(left, right) + 12;

  // What was sold.
  const discounted = sums.discount > 0n;
  const coded = registered || invoice.lines.some(({ code }) => code.trim());
  const columns = [
    { name: "#", width: 20, end: false }, { name: words.item, width: 0, end: false }, ...(coded ? [{ name: words.hsn, width: 54, end: false }] : []),
    { name: words.quantity, width: 62, end: true }, { name: words.price, width: 68, end: true }, ...(discounted ? [{ name: words.discount, width: 52, end: true }] : []),
    ...(taxed ? [{ name: words.rate, width: 42, end: true }] : []), { name: taxed ? words.taxable : words.amount, width: 84, end: true },
  ];
  columns[1]!.width = WIDTH - columns.reduce((sum, { width }) => sum + width, 0);
  const row = (cells: string[][], look: Look, shade = false) => {
    const height = Math.max(...cells.map(({ length }) => length)) * LEADING + 5;
    if (shade) sheet.add({ kind: "box", x: PAPER.edge, y: sheet.y, width: WIDTH, height, color: SHADE });
    let x = PAPER.edge;
    cells.forEach((lines, i) => {
      const { width, end } = columns[i]!;
      lines.forEach((line, n) => sheet.text(line, end ? x + width - 4 : x + 4, sheet.y + SIZE + 2 + n * LEADING, { ...look, align: end ? "end" : "start" }));
      x += width;
    });
    sheet.y += height;
  };
  const head = () => row(columns.map(({ name, width }) => sheet.wrap(name, width - 6, 8, true)), { size: 8, bold: true }, true);
  sheet.need(60);
  head();
  let count = 0;
  invoice.lines.forEach((line, i) => {
    const sum = sums.lines[i];
    if (!sum) return;
    const cells = [
      `${++count}`, line.text.trim(), ...(coded ? [line.code.trim()] : []), `${plainNumber(sum.quantity, 3)} ${line.unit.trim()}`.trim(), rupees(sum.price),
      ...(discounted ? [sum.discount ? `${plainNumber(sum.discount, 3)}%` : ""] : []), ...(taxed ? [`${plainNumber(sum.rate, 3)}%`] : []), rupees(sum.taxable),
    ].map((cell, k) => sheet.wrap(cell, columns[k]!.width - 8));
    // What is longer than a page goes on over the next ones.
    for (let from = 0, more = Math.max(...cells.map(({ length }) => length)); from < more;) {
      if (sheet.need(Math.min(more - from, 3) * LEADING + 5)) head();
      const room = Math.max(1, Math.floor((BOTTOM - sheet.y - 5) / LEADING));
      row(cells.map((cell) => cell.slice(from, from + room)), {});
      from += room;
    }
    sheet.rule();
  });
  sheet.y += 10;

  // The tax by its rate.
  const state = sums.union ? words.utgst : words.sgst;
  if (sums.byRate.length) {
    const names = [words.rate, words.taxable, ...(sums.within ? [words.cgst, state] : [words.igst]), words.tax];
    const width = WIDTH / names.length;
    sheet.need(LEADING * (sums.byRate.length + 1) + 10);
    const line = (cells: string[], look: Look) => { cells.forEach((cell, i) => sheet.text(cell, i ? PAPER.edge + width * (i + 1) - 4 : PAPER.edge + 4, sheet.y + SIZE + 1, { ...look, align: i ? "end" : "start" })); sheet.y += LEADING + 2; };
    line(names, { size: 8, bold: true, color: GREY });
    sheet.rule();
    for (const { rate, taxable, half: part, tax } of sums.byRate) {
      if (sheet.need(LEADING + 2)) line(names, { size: 8, bold: true, color: GREY });
      const each = `${plainNumber(rate * 5n, 4)}%`;
      line([`${plainNumber(rate, 3)}%`, rupees(taxable), ...(sums.within ? [`${rupees(part)} (${each})`, `${rupees(part)} (${each})`] : [rupees(tax)]), rupees(tax)], {});
    }
    sheet.rule();
    sheet.y += 10;
  }

  // The sums, beside what else there is to say.
  const parts = sums.within && taxed ? [[words.cgst, sums.tax / 2n], [state, sums.tax / 2n]] as const : taxed ? [[words.igst, sums.tax]] as const : [];
  const lines: [string, string][] = [
    ...(discounted ? [[words.before, rupees(sums.before)], [words.discount, `-${rupees(sums.discount)}`]] as [string, string][] : []),
    ...(taxed ? [[words.taxable, rupees(sums.taxable)]] as [string, string][] : discounted ? [] : [[words.before, rupees(sums.before)]] as [string, string][]),
    ...parts.map(([label, value]): [string, string] => [invoice.reverse ? `${label} ${words.byBuyer}` : label, invoice.reverse ? `(${rupees(value)})` : rupees(value)]),
    ...(sums.rounding ? [[words.rounding, rupees(sums.rounding)]] as [string, string][] : []),
  ];
  const paise = sums.total % 100n;
  const spoken = `${words.rupees} ${inWords(sums.total / 100n, words.numbers)}${paise ? ` ${words.paise.replace("{}", inWords(paise, words.numbers))}` : ""} ${words.only}`;
  const said = sheet.wrap(spoken, half - 10);
  sheet.need(Math.max(lines.length * LEADING + 40, said.length * LEADING) + 10);
  const start = sheet.y;
  for (const line of said) { sheet.text(line, PAPER.edge, sheet.y + SIZE, { bold: true }); sheet.y += LEADING; }
  const after = sheet.y;
  sheet.y = start;
  for (const [label, value] of lines) { sheet.text(label, middle, sheet.y + SIZE, { color: GREY }); sheet.text(value, RIGHT - 4, sheet.y + SIZE, { align: "end" }); sheet.y += LEADING; }
  sheet.y += 4;
  sheet.add({ kind: "box", x: middle - 6, y: sheet.y, width: RIGHT - middle + 6, height: 22, color: SHADE });
  sheet.text(receipt ? words.received : words.total, middle, sheet.y + 15, { size: 11, bold: true });
  sheet.text(`₹${rupees(sums.total)}`, RIGHT - 4, sheet.y + 15, { size: 11, bold: true, align: "end" });
  sheet.y = Math.max(after, sheet.y + 22) + 16;

  for (const [title, text] of [[words.payment, receipt ? "" : invoice.payment], [words.notes, invoice.notes]] as const) {
    if (!text.trim()) continue;
    sheet.need(LEADING * 2 + 4);
    sheet.text(title, PAPER.edge, sheet.y + 8, { size: 8, color: GREY });
    sheet.y += LEADING;
    for (const line of sheet.wrap(text.trim(), WIDTH)) { sheet.need(LEADING); sheet.text(line, PAPER.edge, sheet.y + SIZE); sheet.y += LEADING; }
    sheet.y += 8;
  }
  sheet.need(64);
  for (const line of sheet.wrap(`${words.sign} ${invoice.seller.name}`.trim(), half).slice(0, 2)) { sheet.text(line, RIGHT, sheet.y + SIZE, { align: "end" }); sheet.y += LEADING; }
  sheet.text(words.signer, RIGHT, sheet.y + 40, { size: 8, color: GREY, align: "end" });
}
