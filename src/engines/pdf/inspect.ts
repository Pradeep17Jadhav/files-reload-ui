import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { PdfiumDocument } from "./pdfium";
import type { PdfInfo } from "./types";

/** A picture of a page, at most `width` wide and never absurdly tall. */
export async function pagePicture(doc: PdfiumDocument, page: number, width: number, size: { width: number; height: number }): Promise<Blob> {
  const scale = Math.min(width / size.width, (width * 2) / size.height);
  const image = doc.render(page, Math.max(1, Math.round(size.width * scale)), Math.max(1, Math.round(size.height * scale)));
  if (typeof OffscreenCanvas === "undefined") {
    // Older browsers. Everything that works on whole pages can still be used with this.
    const { default: encode } = await import("@jsquash/jpeg/encode");
    return new Blob([await encode(image, { quality: 85 })], { type: MIME.jpg });
  }
  const canvas = new OffscreenCanvas(image.width, image.height);
  canvas.getContext("2d")!.putImageData(image, 0, 0);
  return canvas.convertToBlob({ type: MIME.jpg, quality: 0.85 });
}

export async function inspectPdf(file: Blob, allowProtected: boolean): Promise<PdfInfo | null> {
  let doc: PdfiumDocument;
  try {
    doc = await PdfiumDocument.open(new Uint8Array(await file.arrayBuffer()));
  } catch (error) {
    if (allowProtected && error instanceof AppError && error.code === "protected") return null;
    throw error;
  }
  try {
    if (allowProtected) {
      if (!doc.encrypted) throw new AppError("not-protected");
      return null;
    }
    if (doc.encrypted) throw new AppError("protected");
    const sizes = doc.sizes();
    if (!sizes.length) throw new AppError("damaged");
    return { pages: sizes.length, sizes, signed: doc.signed, preview: await pagePicture(doc, 0, 240, sizes[0]!) };
  } finally {
    doc.close();
  }
}
