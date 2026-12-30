import { concatTransformationMatrix, drawObject, type PDFRawStream, type PDFRef } from "@cantoo/pdf-lib";
import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { scaleToSide, type Size } from "../../lib/geometry";
import { checkSize, fromPixels, release } from "../image/canvas";
import { encode } from "../image/encode";
import { filterOf, loadPdf, name, numberIn, picturesOn, savePdf } from "./document";
import { PdfiumDocument } from "./pdfium";

/** Shorter than this it is a line, a dot or an icon. */
const SMALL = 48;
const MAX_SIDE = 14_000;

export interface TakenPicture {
  page: number;
  blob: Blob;
  kind: "jpg" | "png";
}

/**
 * The pictures inside a PDF, at their own size and not as they are shown on the page. A JPG comes out byte for byte.
 * PDF can store others in many ways, so each is put on a page of its own and drawn there pixel by pixel.
 */
export async function takePictures(file: Blob, small: boolean, progress: (value: number) => void): Promise<{ pictures: TakenPicture[]; skipped: number }> {
  const doc = await loadPdf(file);
  const found = new Map<PDFRef, { page: number; stream: PDFRawStream } & Size>();
  const tiny = new Set<PDFRef>();
  for (const [index, page] of doc.getPages().entries()) {
    for (const { ref, stream } of picturesOn(doc, page)) {
      const { dict } = stream;
      if (found.has(ref) || String(dict.lookup(name("ImageMask"))) === "true") continue;
      const [width, height] = [numberIn(dict, "Width"), numberIn(dict, "Height")];
      if (!width || !height) continue;
      if (!small && Math.min(width, height) < SMALL) tiny.add(ref);
      else found.set(ref, { page: index, stream, width, height });
    }
  }
  const count = doc.getPageCount();
  if (!found.size) throw new AppError(tiny.size ? "only-small-pictures" : "no-pictures");

  const isPlainJpg = ({ dict }: PDFRawStream) => filterOf(dict) === "/DCTDecode" && !["SMask", "Mask", "Decode"].some((key) => dict.has(name(key)));
  const drawn: PDFRef[] = [];
  for (const [ref, { stream, width, height }] of found) {
    if (isPlainJpg(stream)) continue;
    checkSize(width, height);
    const scale = scaleToSide({ width, height }, MAX_SIDE);
    const page = doc.addPage([width * scale, height * scale]);
    page.pushOperators(concatTransformationMatrix(width * scale, 0, 0, height * scale, 0, 0), drawObject(page.node.newXObject("Image", ref)));
    drawn.push(ref);
  }
  const pictures: TakenPicture[] = [];
  const take = async (shown: PdfiumDocument | null) => {
    for (const [ref, { page, stream, width, height }] of found) {
      const at = drawn.indexOf(ref);
      if (at < 0) pictures.push({ page, kind: "jpg", blob: new Blob([stream.contents as Uint8Array<ArrayBuffer>], { type: MIME.jpg }) });
      else {
        const data = shown!.render(count + at, width, height, true);
        const picture = fromPixels(data);
        pictures.push({ page, kind: "png", blob: await encode(picture, data, "png", { quality: 100 }) });
        release(picture);
      }
      progress(pictures.length / found.size);
    }
  };
  await (drawn.length ? PdfiumDocument.use(await savePdf(doc), take) : take(null));
  return { pictures, skipped: tiny.size };
}
