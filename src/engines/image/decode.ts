import { bytesOf } from "../../lib/blobs";
import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { checkSize, fromPixels, release, surface, type Surface } from "./canvas";
import { readSize } from "./metadata";
import type { ImageSource } from "./types";

async function decodeTiff(data: Blob, page: number): Promise<{ image: Surface; pages: number }> {
  const UTIF = (await import("utif2")).default;
  const bytes = await data.arrayBuffer();
  let ifds;
  try {
    // Some entries only hold settings or a mask, and are not a page.
    ifds = UTIF.decode(bytes).filter((ifd) => ifd["t256"] && ifd["t257"]);
  } catch {
    throw new AppError("damaged");
  }
  const ifd = ifds[Math.min(page, ifds.length - 1)];
  if (!ifd) throw new AppError("damaged");
  checkSize((ifd["t256"] as number[])[0]!, (ifd["t257"] as number[])[0]!);
  UTIF.decodeImage(bytes, ifd);
  if (!ifd.width || !ifd.data?.length) throw new AppError("damaged");
  const rgba = new Uint8ClampedArray(UTIF.toRGBA8(ifd));
  const image = orient(fromPixels(new ImageData(rgba, ifd.width, ifd.height)), (ifd["t274"] as number[] | undefined)?.[0] ?? 1);
  return { image, pages: ifds.length };
}

/** The whole picture that Photoshop keeps beside the layers. */
async function decodePsd(data: Blob): Promise<Surface> {
  const bytes = await data.arrayBuffer();
  const v = new DataView(bytes);
  if (bytes.byteLength < 26) throw new AppError("damaged");
  checkSize(v.getUint32(18), v.getUint32(14));
  const { initializeCanvas, readPsd } = await import("ag-psd");
  // It asks for a canvas of a page, and there is none in a worker.
  initializeCanvas((width, height) => new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement, (width, height) => new ImageData(width, height));
  let picture;
  try {
    picture = readPsd(bytes, { skipLayerImageData: true, skipThumbnail: true, skipLinkedFilesData: true, useImageData: true, imageResourcesWhitelist: [] }).imageData;
  } catch {
    throw new AppError("odd-psd");
  }
  if (!picture) throw new AppError("odd-psd");
  const { width, height } = picture;
  // Files with 16 or 32 bits for each color.
  const rgba = picture.data instanceof Uint16Array ? Uint8ClampedArray.from(picture.data, (value) => value / 257)
    : picture.data instanceof Float32Array ? Uint8ClampedArray.from(picture.data, (value, i) => 255 * (i % 4 === 3 ? value : value ** (1 / 2.2)))
    : new Uint8ClampedArray(picture.data);
  return fromPixels(new ImageData(rgba, width, height));
}

/** Turns a picture the way its EXIF number says. Browsers do this themselves for their own formats. */
function orient(source: Surface, orientation: number): Surface {
  if (orientation <= 1 || orientation > 8) return source;
  const { width: w, height: h } = source.canvas;
  const swap = orientation >= 5;
  const out = surface(swap ? h : w, swap ? w : h);
  const matrices: Record<number, [number, number, number, number, number, number]> = {
    2: [-1, 0, 0, 1, w, 0],
    3: [-1, 0, 0, -1, w, h],
    4: [1, 0, 0, -1, 0, h],
    5: [0, 1, 1, 0, 0, 0],
    6: [0, 1, -1, 0, h, 0],
    7: [0, -1, -1, 0, h, w],
    8: [0, -1, 1, 0, 0, w],
  };
  out.ctx.setTransform(...matrices[orientation]!);
  out.ctx.drawImage(source.canvas, 0, 0);
  out.ctx.resetTransform();
  release(source);
  return out;
}

/** The largest picture in an ICO, when it is a PNG. The browser picks one by itself otherwise. */
function largestInIco(b: Uint8Array): Blob | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let best = { size: 0, at: 0, length: 0 };
  for (let i = 0; i < v.getUint16(4, true); i++) {
    const at = 6 + i * 16;
    const size = b[at] || 256;
    if (size > best.size) best = { size, length: v.getUint32(at + 8, true), at: v.getUint32(at + 12, true) };
  }
  const data = b.slice(best.at, best.at + best.length);
  return data[0] === 0x89 && data[1] === 0x50 ? new Blob([data], { type: MIME.png }) : null;
}

async function decodeWithWasm(data: Blob, kind: string): Promise<ImageData | null> {
  const bytes = await data.arrayBuffer();
  if (kind === "avif") return (await import("@jsquash/avif/decode")).default(bytes) as Promise<ImageData | null>;
  if (kind === "webp") return (await import("@jsquash/webp/decode")).default(bytes);
  if (kind === "jxl") return (await import("@jsquash/jxl/decode")).default(bytes);
  return null;
}

export async function decode(source: ImageSource): Promise<{ image: Surface; pages: number }> {
  const { data, kind } = source;
  if (data instanceof ImageBitmap) {
    const image = surface(data.width, data.height);
    image.ctx.drawImage(data, 0, 0);
    data.close();
    return { image, pages: 1 };
  }
  if (kind === "tiff") return decodeTiff(data, source.page ?? 0);
  if (kind === "psd") return { image: await decodePsd(data), pages: 1 };
  if (kind === "raw") {
    const { rawPreview } = await import("./raw");
    const { jpg, orientation } = rawPreview(await bytesOf(data));
    const { image } = await decode({ data: new Blob([jpg], { type: MIME.jpg }), kind: "jpg" });
    return { image: orient(image, orientation), pages: 1 };
  }
  // The size sits near the start, except in a JPEG with a large preview inside.
  const size = readSize(await bytesOf(data.slice(0, 1_000_000)), kind);
  if (size) checkSize(size.width, size.height);

  let blob = new Blob([data], { type: MIME[kind] });
  if (kind === "ico") blob = largestInIco(await bytesOf(data)) ?? blob;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    if (kind === "heic") {
      const { decodeHeic } = await import("./heic");
      return { image: fromPixels(await decodeHeic(await bytesOf(data))), pages: 1 };
    }
    let image: ImageData | null = null;
    try {
      image = await decodeWithWasm(data, kind);
    } catch {
      // Reported below.
    }
    if (image) return { image: fromPixels(image), pages: 1 };
    throw new AppError("damaged");
  }
  try {
    const image = surface(bitmap.width, bitmap.height);
    image.ctx.drawImage(bitmap, 0, 0);
    return { image, pages: 1 };
  } finally {
    bitmap.close();
  }
}
