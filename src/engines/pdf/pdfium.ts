import wasmUrl from "@embedpdf/pdfium/pdfium.wasm?url";
import type { WrappedPdfiumModule } from "@embedpdf/pdfium";
import { AppError } from "../../lib/errors";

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

export interface PageSize {
  /** In points, 72 to the inch, the way the page is shown. */
  width: number;
  height: number;
}

const FPDF_ANNOT = 0x01;
const FPDF_REVERSE_BYTE_ORDER = 0x10;
const FPDF_ERR_PASSWORD = 4;

export class PdfiumDocument {
  private constructor(
    private readonly m: WrappedPdfiumModule,
    private readonly data: number,
    private readonly doc: number,
  ) {}

  static async open(bytes: Uint8Array): Promise<PdfiumDocument> {
    const m = await (engine ??= load());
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
    const sizes = Array.from({ length: this.pageCount }, (_, i) => {
      if (!this.m.FPDF_GetPageSizeByIndexF(this.doc, i, at)) return { width: 595, height: 842 };
      const v = new DataView(heap(this.m).buffer, at, 8);
      return { width: v.getFloat32(0, true) || 595, height: v.getFloat32(4, true) || 842 };
    });
    pdfium.wasmExports.free(at);
    return sizes;
  }

  render(index: number, width: number, height: number): ImageData {
    const { m } = this;
    const page = m.FPDF_LoadPage(this.doc, index);
    if (!page) throw new AppError("damaged");
    const bitmap = m.FPDFBitmap_Create(width, height, 0);
    try {
      if (!bitmap) throw new AppError("memory");
      m.FPDFBitmap_FillRect(bitmap, 0, 0, width, height, 0xffffffff);
      m.FPDF_RenderPageBitmap(bitmap, page, 0, 0, width, height, 0, FPDF_ANNOT | FPDF_REVERSE_BYTE_ORDER);
      const at = m.FPDFBitmap_GetBuffer(bitmap);
      const pixels = new Uint8ClampedArray(heap(m).slice(at, at + width * height * 4).buffer);
      for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
      return new ImageData(pixels, width, height);
    } finally {
      if (bitmap) m.FPDFBitmap_Destroy(bitmap);
      m.FPDF_ClosePage(page);
    }
  }

  close(): void {
    this.m.FPDF_CloseDocument(this.doc);
    this.m.pdfium.wasmExports.free(this.data);
  }
}
