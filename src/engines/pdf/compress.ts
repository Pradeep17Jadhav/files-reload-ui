import { PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFRef, type PDFDocument, type PDFObject } from "@cantoo/pdf-lib";
import { unzlibSync } from "fflate";
import { fromPixels, pixels, release, surface, type Surface } from "../image/canvas";
import { resizeTo } from "../image/ops";
import { loadPdf, savePdf } from "./draw";
import { pdfBlob } from "./pages";
import { QpdfSession } from "./qpdf";
import type { CompressLevel, PdfNote, PdfOutput } from "./types";

interface Setting {
  dpi: number;
  quality: number;
}
const LEVELS: Record<CompressLevel, Setting> = {
  light: { dpi: 220, quality: 85 },
  balanced: { dpi: 150, quality: 75 },
  strong: { dpi: 110, quality: 60 },
};
/** From best to smallest. The last one is as low as a page can go and still be read. */
const LADDER: Setting[] = [
  { dpi: 220, quality: 85 }, { dpi: 170, quality: 80 }, { dpi: 150, quality: 72 },
  { dpi: 120, quality: 65 }, { dpi: 100, quality: 55 }, { dpi: 80, quality: 45 },
];
/** Smaller pictures are icons and lines, which are not worth touching. */
const MIN_BYTES = 8_000;

/** Numbers that MozJPEG gives its color spaces. */
const GRAYSCALE = 1;
const YCBCR = 3;

const name = PDFName.of;

interface Picture {
  ref: PDFRef;
  stream: PDFRawStream;
  width: number;
  height: number;
  channels: 1 | 3;
  jpeg: boolean;
  /** The largest this picture is ever shown, in inches: at most the page it is on. */
  inches: [number, number];
}

function channelsOf(doc: PDFDocument, dict: PDFDict): 1 | 3 | null {
  const space = dict.lookup(name("ColorSpace"));
  if (space === name("DeviceRGB")) return 3;
  if (space === name("DeviceGray")) return 1;
  if (space instanceof PDFArray && space.lookup(0) === name("ICCBased")) {
    const profile = space.lookup(1);
    const n = profile instanceof PDFRawStream ? doc.context.lookup(profile.dict.get(name("N"))) : undefined;
    const count = n instanceof PDFNumber ? n.asNumber() : 0;
    return count === 3 || count === 1 ? count : null;
  }
  return null;
}

function filterOf(dict: PDFDict): string | null {
  const filter = dict.lookup(name("Filter"));
  const only = filter instanceof PDFArray ? (filter.size() === 1 ? filter.lookup(0) : undefined) : filter;
  return only instanceof PDFName ? only.asString() : null;
}

/** Pictures that are safe to write again. Masks, CMYK and black-and-white scans are left alone. */
function findPictures(doc: PDFDocument): Picture[] {
  const found = new Map<PDFRef, Picture>();
  const visit = (resources: PDFObject | undefined, inches: [number, number], seen: Set<PDFDict>) => {
    if (!(resources instanceof PDFDict) || seen.has(resources)) return;
    seen.add(resources);
    const objects = resources.lookup(name("XObject"));
    if (!(objects instanceof PDFDict)) return;
    for (const [, ref] of objects.entries()) {
      const stream = doc.context.lookup(ref);
      if (!(ref instanceof PDFRef) || !(stream instanceof PDFRawStream)) continue;
      const { dict } = stream;
      const subtype = dict.lookup(name("Subtype"));
      if (subtype === name("Form")) {
        visit(dict.lookup(name("Resources")), inches, seen);
        continue;
      }
      if (subtype !== name("Image")) continue;
      const before = found.get(ref);
      if (before) {
        before.inches = [Math.max(before.inches[0], inches[0]), Math.max(before.inches[1], inches[1])];
        continue;
      }
      if (["SMask", "Mask", "ImageMask", "Decode", "SMaskInData"].some((key) => dict.has(name(key)))) continue;
      const number = (key: string) => {
        const value = dict.lookup(name(key));
        return value instanceof PDFNumber ? value.asNumber() : 0;
      };
      const channels = channelsOf(doc, dict);
      const filter = filterOf(dict);
      if (!channels || number("BitsPerComponent") !== 8 || stream.contents.length < MIN_BYTES) continue;
      if (filter !== "/DCTDecode" && filter !== "/FlateDecode") continue;
      found.set(ref, { ref, stream, channels, inches: [...inches], width: number("Width"), height: number("Height"), jpeg: filter === "/DCTDecode" });
    }
  };
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    // A picture can be turned on its page, so only the longer and the shorter side are compared.
    visit(page.node.Resources(), [Math.max(width, height) / 72, Math.min(width, height) / 72], new Set());
  }
  return [...found.values()];
}

/** Undoes the row filters that PNG and PDF share. */
function unfilter(data: Uint8Array, rowBytes: number, rows: number, step: number): Uint8Array | null {
  if (data.length < (rowBytes + 1) * rows) return null;
  const out = new Uint8Array(rowBytes * rows);
  for (let y = 0; y < rows; y++) {
    const type = data[y * (rowBytes + 1)]!;
    const from = y * (rowBytes + 1) + 1;
    const to = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      const left = x >= step ? out[to + x - step]! : 0;
      const up = y ? out[to + x - rowBytes]! : 0;
      const corner = y && x >= step ? out[to + x - rowBytes - step]! : 0;
      let guess = 0;
      if (type === 1) guess = left;
      else if (type === 2) guess = up;
      else if (type === 3) guess = (left + up) >> 1;
      else if (type === 4) {
        const p = left + up - corner;
        const a = Math.abs(p - left);
        const b = Math.abs(p - up);
        const c = Math.abs(p - corner);
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      } else if (type !== 0) return null;
      out[to + x] = data[from + x]! + guess;
    }
  }
  return out;
}

async function readPicture(picture: Picture): Promise<Surface | null> {
  const { stream, width, height, channels } = picture;
  if (picture.jpeg) {
    // The numbers inside are kept as they are, since the PDF says what color they mean.
    const blob = new Blob([stream.contents as Uint8Array<ArrayBuffer>], { type: "image/jpeg" });
    const bitmap = await createImageBitmap(blob, { imageOrientation: "none", colorSpaceConversion: "none" });
    if (bitmap.width !== width || bitmap.height !== height) return null;
    const image = surface(width, height);
    image.ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return image;
  }
  const parms = stream.dict.lookup(name("DecodeParms"));
  const settings = parms instanceof PDFArray ? parms.lookup(0) : parms;
  const setting = (key: string, otherwise: number) => {
    const value = settings instanceof PDFDict ? settings.lookup(name(key)) : undefined;
    return value instanceof PDFNumber ? value.asNumber() : otherwise;
  };
  let data: Uint8Array | null = unzlibSync(stream.contents);
  const predictor = setting("Predictor", 1);
  if (predictor >= 10) {
    if (setting("Columns", 1) !== width || setting("Colors", 1) !== channels || setting("BitsPerComponent", 8) !== 8) return null;
    data = unfilter(data, width * channels, height, channels);
  } else if (predictor !== 1) return null;
  if (!data || data.length < width * height * channels) return null;
  const image = new ImageData(width, height);
  for (let i = 0, from = 0; i < image.data.length; i += 4) {
    image.data[i] = data[from]!;
    image.data[i + 1] = data[channels === 3 ? from + 1 : from]!;
    image.data[i + 2] = data[channels === 3 ? from + 2 : from]!;
    image.data[i + 3] = 255;
    from += channels;
  }
  return fromPixels(image);
}

async function shrinkPicture(doc: PDFDocument, picture: Picture, { dpi, quality }: Setting): Promise<boolean> {
  const long = Math.max(picture.width, picture.height);
  const short = Math.min(picture.width, picture.height);
  const scale = Math.min(1, Math.max((picture.inches[0] * dpi) / long, (picture.inches[1] * dpi) / short));
  let image: Surface | null;
  try {
    image = await readPicture(picture);
  } catch {
    return false; // A picture that cannot be read stays as it is.
  }
  if (!image) return false;
  image = await resizeTo(image, Math.max(1, Math.round(picture.width * scale)), Math.max(1, Math.round(picture.height * scale)));
  const { width, height } = image.canvas;
  const { default: encode } = await import("@jsquash/jpeg/encode");
  const data = new Uint8Array(await encode(pixels(image), {
    quality, color_space: picture.channels === 1 ? GRAYSCALE : YCBCR,
  }));
  release(image);
  // Writing a picture again always costs a little quality, so it has to be worth it.
  if (data.length > picture.stream.contents.length * 0.9) return false;
  const dict = picture.stream.dict.clone(doc.context);
  dict.set(name("Width"), PDFNumber.of(width));
  dict.set(name("Height"), PDFNumber.of(height));
  dict.set(name("Filter"), name("DCTDecode"));
  dict.delete(name("DecodeParms"));
  doc.context.assign(picture.ref, PDFRawStream.of(dict, data));
  return true;
}

async function attempt(file: Blob, setting: Setting, progress: (value: number) => void): Promise<{ blob: Blob; pictures: number }> {
  const doc = await loadPdf(file);
  const pictures = findPictures(doc);
  let changed = 0;
  for (const [i, picture] of pictures.entries()) {
    if (await shrinkPicture(doc, picture, setting)) changed++;
    progress((0.9 * (i + 1)) / pictures.length);
  }
  const input = changed ? await savePdf(doc) : file;
  const session = await QpdfSession.open([new Uint8Array(await input.arrayBuffer())]);
  const [out] = session.run([
    "--object-streams=generate", "--compress-streams=y", "--recompress-flate", "--compression-level=9", "/i0.pdf", "/o.pdf",
  ]);
  return { blob: pdfBlob(out!), pictures: changed };
}

export async function compressPdf(
  file: Blob, level: CompressLevel, targetBytes: number | null, progress: (value: number) => void,
): Promise<PdfOutput> {
  const notes: PdfNote[] = [];
  if (targetBytes && file.size <= targetBytes) return { blob: file, notes: ["kept-original"] };
  let best: { blob: Blob; pictures: number } | null = null;
  const steps = targetBytes ? LADDER : [LEVELS[level]];
  for (const [i, setting] of steps.entries()) {
    // Each try starts from the original, so that quality is only lost once.
    const result = await attempt(file, setting, (value) => progress((i + value) / steps.length));
    if (!best || result.blob.size < best.blob.size) best = result;
    if (!targetBytes || best.blob.size <= targetBytes || result.pictures === 0) break;
  }
  if (best!.pictures === 0) notes.push("no-images");
  if (best!.blob.size >= file.size) return { blob: file, notes: [...notes, "kept-original", ...(targetBytes ? ["target-missed" as const] : [])] };
  if (targetBytes && best!.blob.size > targetBytes) notes.push("target-missed");
  return { blob: best!.blob, notes };
}
