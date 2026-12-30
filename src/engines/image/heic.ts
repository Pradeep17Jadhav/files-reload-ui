import libheifUrl from "libheif-js/libheif-wasm/libheif-bundle.mjs?url";
import { AppError } from "../../lib/errors";
import { checkSize } from "./canvas";
import { isWideColor } from "./metadata";

interface HeifImage {
  get_width(): number;
  get_height(): number;
  is_primary(): boolean;
  /** Fills in the pixels, or gives `null` when they cannot be read. */
  display(target: { data: Uint8ClampedArray; width: number; height: number }, done: (result: unknown) => void): void;
  free?(): void;
}
interface Libheif {
  HeifDecoder: new () => { decode(data: Uint8Array): HeifImage[] };
}

/** By hand, because Firefox ignores the color space of an `ImageData`, which leaves colors dull. Both use the same curve. */
export function p3ToSrgb(data: Uint8ClampedArray): void {
  const linear = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
  const STEPS = 8191;
  const curve = Uint8Array.from({ length: STEPS + 1 }, (_, i) => {
    const x = i / STEPS;
    return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
  });
  const write = (x: number) => curve[x <= 0 ? 0 : x >= 1 ? STEPS : (x * STEPS + 0.5) | 0]!;
  for (let i = 0; i < data.length; i += 4) {
    const r = linear[data[i]!]!;
    const g = linear[data[i + 1]!]!;
    const b = linear[data[i + 2]!]!;
    data[i] = write(1.22494 * r - 0.22494 * g);
    data[i + 1] = write(-0.042057 * r + 1.042057 * g);
    data[i + 2] = write(-0.019638 * r - 0.078636 * g + 1.098274 * b);
  }
}

/**
 * Reads HEIC where the browser cannot. libheif is LGPL, so it has to stay a file of its own that anyone can replace:
 * `?url` makes the build copy it unchanged, and it is only fetched for the first HEIC photo.
 */
export async function decodeHeic(b: Uint8Array): Promise<ImageData> {
  const { default: start } = (await import(/* @vite-ignore */ libheifUrl)) as { default: () => Libheif | Promise<Libheif> };
  const { HeifDecoder } = await start();
  const images = new HeifDecoder().decode(b);
  const image = images.find((candidate) => candidate.is_primary()) ?? images[0];
  if (!image) throw new AppError("damaged");
  const width = image.get_width();
  const height = image.get_height();
  checkSize(width, height);
  const data = new Uint8ClampedArray(width * height * 4);
  const shown = await new Promise((done) => image.display({ data, width, height }, done));
  for (const each of images) each.free?.();
  if (!shown) throw new AppError("damaged");
  // libheif gives the numbers as they are in the file. iPhones mean Display P3 by them.
  if (isWideColor(b, "heic")) p3ToSrgb(data);
  return new ImageData(data, width, height);
}
