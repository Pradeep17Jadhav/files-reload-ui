import wasmUrl from "@embedpdf/pdfium/pdfium.wasm?url";
import type { WrappedPdfiumModule } from "@embedpdf/pdfium";
import { bytesOf } from "../../lib/blobs";
import { AppError } from "../../lib/errors";
import { scaledSize } from "../../lib/geometry";
import { countTo } from "../../lib/lists";
import type { PageArea, PageSize, PageWord } from "./types";

let engine: Promise<WrappedPdfiumModule> | undefined;

async function load(): Promise<WrappedPdfiumModule> {
  const [{ init }, wasm] = await Promise.all([import("@embedpdf/pdfium"), fetch(wasmUrl)]);
  if (!wasm.ok) throw new AppError("internal");
  const module = await init({ wasmBinary: await wasm.arrayBuffer() });
  module.PDFiumExt_Init();
  return module;
}

/** The memory moves when it grows, so it is asked for each time. The types leave it out. */
const heap = (m: WrappedPdfiumModule): Uint8Array<ArrayBuffer> => (m.pdfium as unknown as { HEAPU8: Uint8Array<ArrayBuffer> }).HEAPU8;

const FPDF_ANNOT = 0x01;
const FPDF_REVERSE_BYTE_ORDER = 0x10;
const FPDF_ERR_PASSWORD = 4;

const MAX_SIDE = 16_000;
/** Positions come as whole numbers, so a page is measured in small steps. */
const GRID = 100_000;
const ALONE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;

export class PdfiumDocument {
  /** PDFium draws the answers in a form only through this. */
  private form = 0;
  private formInfo = 0;

  private constructor(
    private readonly m: WrappedPdfiumModule,
    private readonly data: number,
    private readonly doc: number,
  ) {
    if (!m.FPDF_GetFormType(doc)) return;
    this.formInfo = m.PDFiumExt_OpenFormFillInfo();
    this.form = m.PDFiumExt_InitFormFillEnvironment(doc, this.formInfo);
    if (this.form) m.FPDF_SetFormFieldHighlightAlpha(this.form, 0);
  }

  /** Opens a file for one job, and gives its memory back whatever happens. */
  static async use<T>(file: Blob | Uint8Array, job: (doc: PdfiumDocument) => T | Promise<T>): Promise<T> {
    const doc = await PdfiumDocument.open(file);
    try {
      return await job(doc);
    } finally {
      doc.close();
    }
  }

  static async open(file: Blob | Uint8Array): Promise<PdfiumDocument> {
    const bytes = file instanceof Blob ? await bytesOf(file) : file;
    // One that could not be loaded, such as without a connection, is asked for again the next time.
    const m = await (engine ??= load().catch((error: unknown) => {
      engine = undefined;
      throw error;
    }));
    const data = m.pdfium.wasmExports.malloc(bytes.length);
    if (!data) throw new AppError("memory");
    heap(m).set(bytes, data);
    const doc = m.FPDF_LoadMemDocument(data, bytes.length, "");
    if (!doc) {
      const error = m.FPDF_GetLastError();
      m.pdfium.wasmExports.free(data);
      throw new AppError(error === FPDF_ERR_PASSWORD ? "protected" : "damaged");
    }
    return new PdfiumDocument(m, data, doc);
  }

  get pageCount(): number {
    return this.m.FPDF_GetPageCount(this.doc);
  }

  /** Also true for a file that opens without a password but forbids changes. */
  get encrypted(): boolean {
    return this.m.FPDF_GetSecurityHandlerRevision(this.doc) !== -1;
  }

  get signed(): boolean {
    return this.m.FPDF_GetSignatureCount(this.doc) > 0;
  }

  sizes(): PageSize[] {
    const { pdfium } = this.m;
    const at = pdfium.wasmExports.malloc(8);
    const sizes = countTo(this.pageCount).map((i) => {
      if (!this.m.FPDF_GetPageSizeByIndexF(this.doc, i, at)) return { width: 595, height: 842 };
      const v = new DataView(heap(this.m).buffer, at, 8);
      return { width: v.getFloat32(0, true) || 595, height: v.getFloat32(4, true) || 842 };
    });
    pdfium.wasmExports.free(at);
    return sizes;
  }

  /** The words of a page in reading order, as the file has them. A scan has none. */
  words(index: number): PageWord[] {
    const { m } = this;
    const { malloc, free } = m.pdfium.wasmExports;
    const page = m.FPDF_LoadPage(this.doc, index);
    if (!page) return [];
    const content = m.FPDFText_LoadPage(page);
    const numbers = malloc(40);
    const place = this.placeOn(page, numbers + 32);
    const words: PageWord[] = [];
    let word: { text: string; x1: number; y1: number; x2: number; y2: number } | null = null;
    let line = 0;
    const finish = () => {
      if (word) words.push({ text: word.text, line, x: word.x1, y: word.y1, width: word.x2 - word.x1, height: word.y2 - word.y1 });
      word = null;
    };
    const count = m.FPDFText_CountChars(content);
    for (let i = 0; i < count; i++) {
      const code = m.FPDFText_GetUnicode(content, i);
      // 2 stands for a hyphen at the end of a line.
      const letter = code === 2 ? "-" : String.fromCodePoint(code);
      if (code !== 2 && (code < 32 || /\s/.test(letter))) {
        finish();
        if (code === 10) line++;
        continue;
      }
      m.FPDFText_GetCharBox(content, i, numbers, numbers + 8, numbers + 16, numbers + 24);
      const v = new DataView(heap(m).buffer, numbers, 32);
      const [a, b] = [place(v.getFloat64(0, true), v.getFloat64(24, true)), place(v.getFloat64(8, true), v.getFloat64(16, true))];
      const [x1, y1, x2, y2] = [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)];
      // These scripts have no spaces, so each letter stands for itself.
      if (ALONE.test(letter)) finish();
      word = word
        ? { text: word.text + letter, x1: Math.min(word.x1, x1), y1: Math.min(word.y1, y1), x2: Math.max(word.x2, x2), y2: Math.max(word.y2, y2) }
        : { text: letter, x1, y1, x2, y2 };
      if (ALONE.test(letter)) finish();
    }
    finish();
    free(numbers);
    m.FPDFText_ClosePage(content);
    m.FPDF_ClosePage(page);
    return words;
  }

  /** From a point in the file to its place on the page as it is seen, as parts of it. */
  private placeOn(page: number, room: number): (x: number, y: number) => { x: number; y: number } {
    const { m } = this;
    return (x, y) => {
      m.FPDF_PageToDevice(page, 0, 0, GRID, GRID, 0, x, y, room, room + 4);
      const at = new DataView(heap(m).buffer, room, 8);
      return { x: at.getInt32(0, true) / GRID, y: at.getInt32(4, true) / GRID };
    };
  }

  /** Every place of some words, ignoring capitals. */
  find(text: string): PageArea[] {
    const { m } = this;
    const { malloc, free } = m.pdfium.wasmExports;
    const found: PageArea[] = [];
    const words = malloc(text.length * 2 + 2);
    const numbers = malloc(40);
    heap(m).set(new Uint8Array(Uint16Array.from([...Array.from(text, (_, i) => text.charCodeAt(i)), 0]).buffer), words);
    for (let index = 0; index < this.pageCount; index++) {
      const page = m.FPDF_LoadPage(this.doc, index);
      if (!page) continue;
      const content = m.FPDFText_LoadPage(page);
      const place = this.placeOn(page, numbers + 32);
      const search = m.FPDFText_FindStart(content, words, 0, 0);
      while (m.FPDFText_FindNext(search)) {
        const count = m.FPDFText_CountRects(content, m.FPDFText_GetSchResultIndex(search), m.FPDFText_GetSchCount(search));
        for (let i = 0; i < count; i++) {
          m.FPDFText_GetRect(content, i, numbers, numbers + 8, numbers + 16, numbers + 24);
          const v = new DataView(heap(m).buffer, numbers, 40);
          const [left, top, right, bottom] = [0, 8, 16, 24].map((at) => v.getFloat64(at, true)) as [number, number, number, number];
          const [a, b] = [place(left, top), place(right, bottom)];
          found.push({ page: index, x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) });
        }
      }
      m.FPDFText_FindClose(search);
      m.FPDFText_ClosePage(content);
      m.FPDF_ClosePage(page);
    }
    free(words);
    free(numbers);
    return found;
  }

  /** A page drawn sharp enough for `dpi`, or as sharp as the limits of a browser allow. */
  renderAt(index: number, size: PageSize, dpi: number, maxPixels: number): { image: ImageData; lowered: boolean } {
    const wanted = dpi / 72;
    const scale = Math.min(wanted, Math.sqrt(maxPixels / (size.width * size.height)), MAX_SIDE / Math.max(size.width, size.height));
    const { width, height } = scaledSize(size, scale);
    return { image: this.render(index, width, height), lowered: scale < wanted };
  }

  /** `clear` leaves empty places clear instead of white, and leaves out notes and form fields. */
  render(index: number, width: number, height: number, clear = false): ImageData {
    const { m } = this;
    const page = m.FPDF_LoadPage(this.doc, index);
    if (!page) throw new AppError("damaged");
    const bitmap = m.FPDFBitmap_Create(width, height, clear ? 1 : 0);
    try {
      if (!bitmap) throw new AppError("memory");
      m.FPDFBitmap_FillRect(bitmap, 0, 0, width, height, clear ? 0 : 0xffffffff);
      m.FPDF_RenderPageBitmap(bitmap, page, 0, 0, width, height, 0, (clear ? 0 : FPDF_ANNOT) | FPDF_REVERSE_BYTE_ORDER);
      if (this.form && !clear) {
        m.FORM_OnAfterLoadPage(page, this.form);
        m.FPDF_FFLDraw(this.form, bitmap, page, 0, 0, width, height, 0, FPDF_ANNOT | FPDF_REVERSE_BYTE_ORDER);
        m.FORM_OnBeforeClosePage(page, this.form);
      }
      const at = m.FPDFBitmap_GetBuffer(bitmap);
      const pixels = new Uint8ClampedArray(heap(m).slice(at, at + width * height * 4).buffer);
      if (!clear) for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
      return new ImageData(pixels, width, height);
    } finally {
      if (bitmap) m.FPDFBitmap_Destroy(bitmap);
      m.FPDF_ClosePage(page);
    }
  }

  close(): void {
    if (this.form) this.m.PDFiumExt_ExitFormFillEnvironment(this.form);
    if (this.formInfo) this.m.PDFiumExt_CloseFormFillInfo(this.formInfo);
    this.m.FPDF_CloseDocument(this.doc);
    this.m.pdfium.wasmExports.free(this.data);
  }
}
