import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { scaledSize } from "../../lib/geometry";
import { sum } from "../../lib/numbers";
import { fewerColors } from "./fewerColors";
import { fromPixels, release, surface, type Surface } from "./canvas";
import { resizeTo } from "./ops";
import type { WriteFormat } from "./types";

/** Above this size the extra PNG step takes longer than people wait for a few percent. */
const OXIPNG_PIXELS = 16_000_000;

async function canvasPng(source: Surface): Promise<Blob> {
  const blob = await source.canvas.convertToBlob({ type: MIME.png });
  if (blob.type !== MIME.png) throw new AppError("cant-write");
  return blob;
}

async function encodePng(source: Surface, small: boolean): Promise<ArrayBuffer> {
  const png = await (await canvasPng(source)).arrayBuffer();
  if (!small || source.canvas.width * source.canvas.height > OXIPNG_PIXELS) return png;
  const { default: optimise } = await import("@jsquash/oxipng/optimise");
  return optimise(png, { level: 2, interlace: false, optimiseAlpha: true });
}

/** Above this size, packing harder takes seconds longer for about one percent. */
const PACK_PIXELS = 4_000_000;

/** With so few colors a PNG needs one byte for each pixel, which the packer finds out by itself. */
async function encodeFewColors(image: ImageData, colors: number): Promise<ArrayBuffer> {
  const { default: optimise } = await import("@jsquash/oxipng/optimise");
  return optimise(await fewerColors(image, colors), { level: image.width * image.height > PACK_PIXELS ? 1 : 2, interlace: false, optimiseAlpha: true });
}

/** 24-bit rows from the bottom up, each padded to four bytes. */
export function encodeBmp({ data, width, height }: ImageData): Uint8Array<ArrayBuffer> {
  const row = (width * 3 + 3) & ~3;
  const out = new Uint8Array(54 + row * height);
  const v = new DataView(out.buffer);
  out[0] = 0x42;
  out[1] = 0x4d;
  v.setUint32(2, out.length, true);
  v.setUint32(10, 54, true);
  v.setUint32(14, 40, true);
  v.setInt32(18, width, true);
  v.setInt32(22, height, true);
  v.setUint16(26, 1, true);
  v.setUint16(28, 24, true);
  v.setUint32(34, row * height, true);
  v.setInt32(38, 2835, true);
  v.setInt32(42, 2835, true);
  for (let y = 0; y < height; y++) {
    let to = 54 + row * (height - 1 - y);
    let from = y * width * 4;
    for (let x = 0; x < width; x++, from += 4) {
      out[to++] = data[from + 2]!;
      out[to++] = data[from + 1]!;
      out[to++] = data[from]!;
    }
  }
  return out;
}

export function packIco(pngs: readonly { size: number; data: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  let at = 6 + pngs.length * 16;
  const out = new Uint8Array(at + sum(pngs.map(({ data }) => data.length)));
  const v = new DataView(out.buffer);
  v.setUint16(2, 1, true);
  v.setUint16(4, pngs.length, true);
  pngs.forEach(({ size, data }, i) => {
    const entry = 6 + i * 16;
    out[entry] = out[entry + 1] = size === 256 ? 0 : size;
    v.setUint16(entry + 4, 1, true);
    v.setUint16(entry + 6, 32, true);
    v.setUint32(entry + 8, data.length, true);
    v.setUint32(entry + 12, at, true);
    out.set(data, at);
    at += data.length;
  });
  return out;
}

async function encodeIco(image: ImageData, sizes: readonly number[]): Promise<Uint8Array<ArrayBuffer>> {
  const pngs = [];
  for (const size of [...sizes].sort((a, b) => a - b)) {
    const { width, height } = scaledSize(image, size / Math.max(image.width, image.height));
    const small = await resizeTo(fromPixels(image), { width, height });
    const square = surface(size, size);
    square.ctx.drawImage(small.canvas, Math.floor((size - width) / 2), Math.floor((size - height) / 2));
    pngs.push({ size, data: new Uint8Array(await encodePng(square, true)) });
    release(small);
    release(square);
  }
  return packIco(pngs);
}

async function encodeGif({ data, width, height }: ImageData): Promise<Uint8Array<ArrayBuffer>> {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const palette = quantize(data, 256);
  const gif = GIFEncoder();
  gif.writeFrame(applyPalette(data, palette), width, height, { palette });
  gif.finish();
  return new Uint8Array(gif.bytes());
}

export interface EncodeOptions {
  quality: number;
  icoSizes?: readonly number[] | undefined;
  /** Spend more time on a smaller PNG. */
  small?: boolean | undefined;
  /** Writes a PNG with at most this many colors, up to 256, which makes it much smaller. */
  colors?: number | undefined;
}

export async function encode(source: Surface, image: ImageData, format: WriteFormat, options: EncodeOptions): Promise<Blob> {
  const { quality } = options;
  let data: BlobPart;
  switch (format) {
    case "jpg":
      if (image.width > 65_500 || image.height > 65_500) throw new AppError("too-large");
      data = await (await import("@jsquash/jpeg/encode")).default(image, { quality });
      break;
    case "webp":
      if (image.width > 16_383 || image.height > 16_383) throw new AppError("too-large");
      data = await (await import("@jsquash/webp/encode")).default(image, { quality });
      break;
    case "avif":
      data = await (await import("@jsquash/avif/encode")).default(image, { quality, speed: 8 });
      break;
    case "jxl":
      // The usual effort takes three times as long for a few percent.
      data = await (await import("@jsquash/jxl/encode")).default(image, { quality, effort: 5 });
      break;
    case "png":
      data = await (options.colors ? encodeFewColors(image, options.colors) : encodePng(source, options.small ?? true));
      break;
    case "gif":
      data = await encodeGif(image);
      break;
    case "bmp":
      data = encodeBmp(image);
      break;
    case "tiff": {
      const UTIF = (await import("utif2")).default;
      data = UTIF.encodeImage(new Uint8Array(image.data.buffer), image.width, image.height);
      break;
    }
    case "ico":
      data = await encodeIco(image, options.icoSizes?.length ? options.icoSizes : [16, 32, 48]);
      break;
  }
  return new Blob([data], { type: MIME[format] });
}
