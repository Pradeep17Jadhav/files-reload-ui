import {
  clip, concatTransformationMatrix, drawObject, endPath, PDFDocument, popGraphicsState, pushGraphicsState, rectangle, type PDFImage,
} from "@cantoo/pdf-lib";
import { AppError } from "../../lib/errors";
import { picturePage } from "../../lib/pageSize";
import { hasAlpha, pixels, release } from "../image/canvas";
import { decode } from "../image/decode";
import { encode } from "../image/encode";
import { readExif, readOrientation } from "../image/metadata";
import type { ImageSource } from "../image/types";
import { savePdf } from "./draw";
import { PdfiumDocument } from "./pdfium";
import type { PageImageOptions, PageLayout, PdfNote } from "./types";

async function embed(doc: PDFDocument, source: ImageSource): Promise<{ image: PDFImage; orientation: number }> {
  if (source.kind === "jpg" && source.data instanceof Blob) {
    const data = new Uint8Array(await source.data.arrayBuffer());
    try {
      // The JPEG goes in byte for byte. Which way is up is told to the page instead.
      return { image: await doc.embedJpg(data), orientation: readOrientation(readExif(data, "jpg")) };
    } catch {
      // An unusual JPEG. It is decoded like any other picture.
    }
  }
  const { image: picture } = await decode(source);
  const data = pixels(picture);
  // Photos in these formats lost quality before. Storing them without loss would make a file many times larger.
  const photo = (source.kind === "webp" || source.kind === "avif" || source.kind === "heic" || source.kind === "jpg") && !hasAlpha(data);
  const blob = await encode(picture, data, photo ? "jpg" : "png", { quality: 95, small: false });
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
    const { image, orientation } = await embed(doc, source);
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

export async function pdfToImages(
  file: Blob, options: PageImageOptions, progress: (value: number) => void,
): Promise<{ images: { page: number; blob: Blob }[]; pageCount: number; notes: PdfNote[] }> {
  const doc = await PdfiumDocument.open(new Uint8Array(await file.arrayBuffer()));
  if (doc.encrypted) throw new AppError("protected");
  const sizes = doc.sizes();
  const pages = (options.pages ?? [...sizes.keys()]).filter((page) => page < sizes.length);
  const notes: PdfNote[] = [];
  const images = [];
  for (const [i, page] of pages.entries()) {
    const { width, height } = sizes[page]!;
    const wanted = options.dpi / 72;
    const scale = Math.min(wanted, Math.sqrt(MAX_RENDER / (width * height)), 16_000 / Math.max(width, height));
    if (scale < wanted && !notes.length) notes.push("dpi-lowered");
    const image = doc.render(page, Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
    const { fromPixels } = await import("../image/canvas");
    const picture = fromPixels(image);
    images.push({ page, blob: await encode(picture, image, options.format, { quality: options.quality, small: false }) });
    release(picture);
    progress((i + 1) / pages.length);
  }
  doc.close();
  return { images, pageCount: sizes.length, notes };
}
