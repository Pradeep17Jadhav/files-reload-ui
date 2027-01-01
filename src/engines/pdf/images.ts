import {
  clip, concatTransformationMatrix, drawObject, endPath, PDFDocument, popGraphicsState, pushGraphicsState, rectangle, type PDFImage,
} from "@cantoo/pdf-lib";
import { bytesOf } from "../../lib/blobs";
import { AppError } from "../../lib/errors";
import type { Size } from "../../lib/geometry";
import { picturePage } from "../../lib/pageSize";
import { fromPixels, hasAlpha, pixels, release } from "../image/canvas";
import { decode } from "../image/decode";
import { encode } from "../image/encode";
import { readExif, readOrientation } from "../image/metadata";
import { applyOp } from "../image/ops";
import type { ImageSource } from "../image/types";
import { savePdf } from "./document";
import { PdfiumDocument } from "./pdfium";
import type { PageImageOptions, PageLayout, PdfNote } from "./types";

/** Photos in these formats lost quality before. Storing them without loss would make a file many times larger. */
const LOSSY: readonly ImageSource["kind"][] = ["webp", "avif", "heic", "jpg", "jxl"];

async function embed(doc: PDFDocument, source: ImageSource, solid: boolean): Promise<{ image: PDFImage; orientation: number }> {
  if (source.kind === "jpg" && source.data instanceof Blob) {
    const data = await bytesOf(source.data);
    try {
      // The JPEG goes in byte for byte. Which way is up is told to the page instead.
      return { image: await doc.embedJpg(data), orientation: readOrientation(readExif(data, "jpg")) };
    } catch {
      // An unusual JPEG. It is decoded like any other picture.
    }
  }
  let { image: picture } = await decode(source);
  if (solid) picture = await applyOp(picture, { type: "flatten", color: "#ffffff" });
  const data = pixels(picture);
  const photo = (solid || LOSSY.includes(source.kind)) && !hasAlpha(data);
  const blob = await encode(picture, data, photo ? "jpg" : "png", { quality: 100, small: false });
  release(picture);
  const bytes = await blob.arrayBuffer();
  return { image: photo ? await doc.embedJpg(bytes) : await doc.embedPng(bytes), orientation: 1 };
}

/** Draws the unit square of an image, turned and mirrored by its EXIF number, into a box. */
function matrix(orientation: number, x: number, y: number, w: number, h: number): [number, number, number, number, number, number] {
  switch (orientation) {
    case 2: return [-w, 0, 0, h, x + w, y];
    case 3: return [-w, 0, 0, -h, x + w, y + h];
    case 4: return [w, 0, 0, -h, x, y + h];
    case 5: return [0, -h, -w, 0, x + w, y + h];
    case 6: return [0, -h, w, 0, x, y + h];
    case 7: return [0, h, w, 0, x, y];
    case 8: return [0, h, -w, 0, x + w, y];
    default: return [w, 0, 0, h, x, y];
  }
}

export async function imagesToPdf(sources: ImageSource[], layout: PageLayout, progress: (value: number) => void = () => {}): Promise<Blob> {
  const doc = await PDFDocument.create();
  for (const [i, source] of sources.entries()) {
    const { image, orientation } = await embed(doc, source, !!layout.solid);
    const sideways = orientation >= 5;
    const width = sideways ? image.height : image.width;
    const height = sideways ? image.width : image.height;
    const { width: pageWidth, height: pageHeight } = picturePage(width, height, layout);
    const areaWidth = pageWidth - 2 * layout.margin;
    const areaHeight = pageHeight - 2 * layout.margin;
    const fit = layout.fit === "cover" ? Math.max : Math.min;
    const scale = fit(areaWidth / width, areaHeight / height);
    const w = width * scale;
    const h = height * scale;
    const page = doc.addPage([pageWidth, pageHeight]);
    const name = page.node.newXObject("Image", image.ref);
    page.pushOperators(
      pushGraphicsState(),
      rectangle(layout.margin, layout.margin, areaWidth, areaHeight),
      clip(),
      endPath(),
      concatTransformationMatrix(...matrix(orientation, (pageWidth - w) / 2, (pageHeight - h) / 2, w, h)),
      drawObject(name),
      popGraphicsState(),
    );
    progress((i + 1) / sources.length);
  }
  return savePdf(doc);
}

const MAX_RENDER = 60_000_000;

export interface PageImages {
  images: (Size & { page: number; blob: Blob })[];
  notes: PdfNote[];
}

export const pdfToImages = (file: Blob, options: PageImageOptions, progress: (value: number) => void): Promise<PageImages> =>
  PdfiumDocument.use(file, async (doc) => {
    if (doc.encrypted) throw new AppError("protected");
    const sizes = doc.sizes();
    const pages = (options.pages ?? [...sizes.keys()]).filter((page) => page < sizes.length);
    const result: PageImages = { images: [], notes: [] };
    for (const [i, page] of pages.entries()) {
      const { image, lowered } = doc.renderAt(page, sizes[page]!, options.dpi, MAX_RENDER);
      if (lowered && !result.notes.length) result.notes.push("dpi-lowered");
      const picture = fromPixels(image);
      result.images.push({ page, width: image.width, height: image.height, blob: await encode(picture, image, options.format, { quality: options.quality, small: false }) });
      release(picture);
      progress((i + 1) / pages.length);
    }
    return result;
  });
