import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { scaledSize } from "../../lib/geometry";
import { PdfiumDocument } from "./pdfium";
import type { PageSize, PdfInfo, Takes } from "./types";

const PREVIEW_WIDTH = 240;

/** A picture of a page, at most `width` wide and never absurdly tall. */
export async function pagePicture(doc: PdfiumDocument, page: number, width: number, size: PageSize): Promise<Blob> {
  const { width: w, height: h } = scaledSize(size, Math.min(width / size.width, (width * 2) / size.height));
  const image = doc.render(page, w, h);
  if (typeof OffscreenCanvas === "undefined") {
    // Older browsers. Everything that works on whole pages can still be used with this.
    const { default: encode } = await import("@jsquash/jpeg/encode");
    return new Blob([await encode(image, { quality: 85 })], { type: MIME.jpg });
  }
  const canvas = new OffscreenCanvas(w, h);
  canvas.getContext("2d")!.putImageData(image, 0, 0);
  return canvas.convertToBlob({ type: MIME.jpg, quality: 0.85 });
}

/** `null` for a file that only a tool for such files can take, which has no pages to show yet. */
export async function inspectPdf(file: Blob, takes: Takes | null): Promise<PdfInfo | null> {
  try {
    return await PdfiumDocument.use(file, async (doc) => {
      if (doc.encrypted) throw new AppError("protected");
      if (takes === "protected") throw new AppError("not-protected");
      const sizes = doc.sizes();
      if (!sizes.length) throw new AppError("damaged");
      return { pages: sizes.length, sizes, signed: doc.signed, preview: await pagePicture(doc, 0, PREVIEW_WIDTH, sizes[0]!) };
    });
  } catch (error) {
    if (error instanceof AppError && error.code === takes) return null;
    throw error;
  }
}
