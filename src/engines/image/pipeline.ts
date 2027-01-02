import { bytesOf } from "../../lib/blobs";
import { Cache } from "../../lib/cache";
import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { scaledSize, scaleToSide } from "../../lib/geometry";
import { fromPixels, hasAlpha, pixels, release, scaledCopy, surface, type Surface } from "./canvas";
import { compose, openEdited, type Composition } from "./compose";
import { decode } from "./decode";
import { encode } from "./encode";
import { colorsAt } from "./fewerColors";
import { drawFrames, gifWriter, readGif } from "./gif";
import {
  addExif, hasMetadata, isAnimatedGif, isAnimatedPngOrWebp, isWideColor, keepsMetadata, readExif,
  uprightExif, withoutDetails,
} from "./metadata";
import { applyOp, resizeTo, scaleOp } from "./ops";
import {
  ALPHA_FORMATS, LOSSY_FORMATS, type EditedSource, type ImageInfo, type ImageJob, type ImageNote, type ImageOutput, type ImageResult, type ImageSource, type Op, type PreviewJob,
} from "./types";

const PREVIEW_SIDE = 1000;

async function sourceBytes(source: ImageSource): Promise<Uint8Array | null> {
  return source.data instanceof Blob ? bytesOf(source.data) : null;
}

function sourceNotes(b: Uint8Array | null, source: ImageSource): ImageNote[] {
  if (!b) return [];
  const notes: ImageNote[] = [];
  // A GIF keeps moving if it stays a GIF. Those who ask for the notes know if it does.
  if (isAnimatedPngOrWebp(b, source.kind)) notes.push("first-frame");
  if (isWideColor(b, source.kind)) notes.push("srgb");
  return notes;
}

/** Small copies to try edits on. With them, a large photo is only opened once while its options change. */
const copies = new Cache<{ image: Surface; scale: number }>(6, 64_000_000, ({ image }) => release(image));
/** Edits that take so long that what they made is kept too. */
const SLOW: readonly Op["type"][] = ["erase"];

const keep = (key: string, image: Surface, scale: number): void => {
  const copy = scaledCopy(image, image.canvas);
  if (!copies.set(key, { image: copy, scale }, image.canvas.width * image.canvas.height * 4)) release(copy);
};

/** The picture after its edits, made on a small copy of it. */
export async function previewImage({ source, before, ops, side, key }: PreviewJob): Promise<Blob> {
  const keyAfter = (count: number) => `${key}|${JSON.stringify(ops.slice(0, count))}`;
  // The longest way that was gone before.
  let done = ops.length;
  while (done > 0 && !(SLOW.includes(ops[done - 1]!.type) && copies.get(keyAfter(done)))) done--;
  let known = copies.get(keyAfter(done));
  if (known) {
    if (source.data instanceof ImageBitmap) source.data.close();
  } else {
    const whole = await openEdited({ source, before });
    const scale = scaleToSide(whole.canvas, side);
    known = { image: await resizeTo(whole, scaledSize(whole.canvas, scale)), scale };
    keep(keyAfter(0), known.image, scale);
  }
  const { scale } = known;
  let image = scaledCopy(known.image, known.image.canvas);
  for (const [i, op] of ops.entries()) {
    if (i < done) continue;
    image = await applyOp(image, scaleOp(op, scale));
    if (SLOW.includes(op.type)) keep(keyAfter(i + 1), image, scale);
  }
  const blob = await image.canvas.convertToBlob({ type: MIME.png });
  release(image);
  return blob;
}

export async function inspectImage(source: ImageSource): Promise<ImageInfo> {
  const b = await sourceBytes(source);
  const decoded = await decode(source);
  const { width, height } = decoded.image.canvas;
  // The browser's own scaling is much faster than ours, and good enough to look at.
  const image = scaledCopy(decoded.image, scaledSize({ width, height }, scaleToSide({ width, height }, PREVIEW_SIDE)));
  release(decoded.image);
  const alpha = hasAlpha(pixels(image));
  const preview = await image.canvas.convertToBlob(alpha ? { type: MIME.png } : { type: MIME.jpg, quality: 0.85 });
  release(image);
  return {
    width, height, alpha, preview,
    pages: decoded.pages,
    frames: b && source.kind === "gif" && isAnimatedGif(b) ? readGif(b).frames.length : 1,
    metadata: b ? hasMetadata(b, source.kind) : false,
    notes: sourceNotes(b, source),
  };
}

/** For a PNG, which has colors to leave out in the place of a quality. 0 keeps them all. */
const COLORS = [0, 256, 128, 64];
const FEWEST_COLORS = [32, 16];

/** Finds the best quality that fits, then makes the picture smaller if even a low quality does not. */
async function encodeToTarget(
  image: Surface, job: ImageJob, target: number, progress: (value: number) => void,
): Promise<{ blob: Blob; image: Surface; scaled: boolean; fewer?: boolean }> {
  const { format, allowSmaller, icoSizes } = job.output;
  const lossy = LOSSY_FORMATS.includes(format);
  let current = image;
  let data = pixels(current);
  let scaled = false;
  for (let round = 0; ; round++) {
    let best: Blob | null = null;
    let smallest: Blob | null = null;
    let fewer = false;
    if (format === "png") {
      // A picture that was made smaller is so because all of its colors did not fit, so they are not tried again.
      const steps = [...COLORS.slice(scaled ? 1 : 0), ...(allowSmaller ? [] : FEWEST_COLORS)];
      for (const [i, colors] of steps.entries()) {
        const blob = await encode(current, data, format, { quality: 100, colors });
        if (!smallest || blob.size < smallest.size) smallest = blob;
        progress(Math.min(0.95, 0.3 + round * 0.1 + ((i + 1) / steps.length) * 0.1));
        if (blob.size > target) continue;
        best = blob;
        fewer = colors > 0;
        break;
      }
    }
    // Without leave to take pixels away, a rough picture is better than one that a form turns away.
    let low = allowSmaller ? 30 : 10;
    let high = format === "png" ? 0 : lossy ? 95 : low;
    while (low <= high) {
      const quality = lossy ? Math.round((low + high) / 2) : 100;
      const blob = await encode(current, data, format, { quality, icoSizes });
      if (!smallest || blob.size < smallest.size) smallest = blob;
      if (blob.size <= target) {
        best = blob;
        low = quality + 1;
      } else high = quality - 1;
      if (!lossy) break;
      progress(Math.min(0.95, 0.3 + round * 0.1 + (1 - (high - low) / 85) * 0.1));
    }
    if (best) return { blob: best, image: current, scaled, fewer };
    const { width, height } = current.canvas;
    // Below this a picture is hardly a picture any more. The smallest one is the answer then.
    if (!allowSmaller || Math.max(width, height) < 200 || round >= 7) return { blob: smallest!, image: current, scaled };
    const factor = Math.min(0.85, Math.max(0.5, Math.sqrt(target / smallest!.size)));
    current = await resizeTo(current, scaledSize({ width, height }, factor));
    data = pixels(current);
    scaled = true;
  }
}

/** Every frame of a GIF goes through the edits on its own. */
async function animate(b: Uint8Array, job: ImageJob, notes: ImageNote[], progress: (value: number) => void): Promise<ImageResult> {
  const { targetBytes, allowSmaller, background } = job.output;
  const gif = readGif(b);
  const original = { blob: new Blob([b as Uint8Array<ArrayBuffer>], { type: MIME.gif }), width: gif.width, height: gif.height, notes: [...notes, "kept-original" as const] };
  if (targetBytes && !job.ops.length && b.length <= targetBytes) return original;
  // Fewer colors first, then a smaller picture.
  const tries: { colors: number; scale: number }[] = targetBytes
    ? [{ colors: 200, scale: 1 }, { colors: 64, scale: 1 }, ...(allowSmaller ? [0.75, 0.55, 0.4, 0.28].map((scale) => ({ colors: 64, scale })) : [])]
    : [{ colors: job.recompress ? 128 : 255, scale: 1 }];
  let best: ImageResult | null = null;
  for (const [round, { colors, scale }] of tries.entries()) {
    const writer = await gifWriter(gif.repeat, colors);
    const ops: Op[] = scale < 1 ? [...job.ops, { type: "resize", unit: "percent", width: scale * 100, height: scale * 100, fit: "inside", enlarge: false }] : job.ops;
    let size = { width: gif.width, height: gif.height };
    let done = 0;
    for (const { image: frame, delay } of drawFrames(b, gif)) {
      let image = fromPixels(frame);
      for (const op of ops) image = await applyOp(image, op);
      image = await applyOp(image, { type: "flatten", color: background ?? "#ffffff" });
      size = { width: image.canvas.width, height: image.canvas.height };
      writer.add(pixels(image), delay);
      release(image);
      progress((round + ++done / gif.frames.length) / tries.length);
    }
    const blob = new Blob([writer.end()], { type: MIME.gif });
    if (!best || blob.size < best.blob.size) best = { blob, ...size, notes: scale < 1 ? [...notes, "target-scaled"] : notes };
    if (!targetBytes || blob.size <= targetBytes) break;
  }
  if (job.recompress && !job.ops.length && best!.blob.size >= b.length) return { ...original, notes: targetBytes ? [...original.notes, "target-missed"] : original.notes };
  if (targetBytes && best!.blob.size > targetBytes) return { ...best!, notes: [...notes, "target-missed"] };
  return best!;
}

/** The size and the pixels of a finished picture, without anything from the file it came from. */
async function write(image: Surface, output: ImageOutput): Promise<ImageResult> {
  const { width, height } = image.canvas;
  const blob = await encode(image, pixels(image), output.format, { quality: output.quality, icoSizes: output.icoSizes, small: !output.fast });
  release(image);
  return { blob, width, height, notes: [] };
}

const backed = (image: Surface, { format, background }: ImageOutput): Surface | Promise<Surface> =>
  (background || !ALPHA_FORMATS.includes(format) ? applyOp(image, { type: "flatten", color: background ?? "#ffffff" }) : image);

export async function processImage(job: ImageJob, progress: (value: number) => void = () => {}): Promise<ImageResult> {
  const { source, output } = job;
  const ops = [...job.before, ...job.ops];
  const b = await sourceBytes(source);
  const notes = sourceNotes(b, source);
  const sameFormat = source.kind === output.format;

  /** The file as it came, at most without its details. `null` when it cannot be the result. */
  const original = b && sameFormat && !ops.length ? (output.removeMetadata ? withoutDetails(b, source.kind) : (b as Uint8Array<ArrayBuffer>)) : null;

  // Nothing to draw.
  if (original && !job.recompress) {
    const { image } = await decode(source); // A damaged file must not pass as a result.
    const { width, height } = image.canvas;
    release(image);
    return { blob: new Blob([original], { type: MIME[output.format] }), width, height, notes: ["untouched"] };
  }

  const moves = b && source.kind === "gif" && isAnimatedGif(b);
  if (moves && sameFormat) return animate(b, { ...job, ops }, notes, progress);
  if (moves && !sameFormat) notes.push("first-frame");

  let { image } = await decode(source);
  progress(0.15);
  for (const op of ops) image = await applyOp(image, op);
  progress(0.3);

  image = await backed(image, output);

  let blob: Blob | null = null;
  if (output.targetBytes && original && original.length <= output.targetBytes) {
    // It fits already.
  } else if (output.targetBytes) {
    // Kept metadata counts towards the limit too.
    const exif = b && !output.removeMetadata ? (readExif(b, source.kind)?.length ?? 0) + 64 : 0;
    const fitted = await encodeToTarget(image, job, Math.max(1, output.targetBytes - exif), progress);
    ({ blob, image } = fitted);
    if (blob.size > output.targetBytes) notes.push("target-missed");
    else if (fitted.scaled) notes.push("target-scaled");
    if (fitted.fewer) notes.push("png-colors");
  } else {
    const colors = job.recompress && output.format === "png" && output.quality < 100 ? colorsAt(output.quality) : undefined;
    blob = await encode(image, pixels(image), output.format, { quality: output.quality, icoSizes: output.icoSizes, small: !output.fast, colors });
    if (job.recompress && output.format === "png") notes.push(colors ? "png-colors" : "png-lossless");
  }
  const { width, height } = image.canvas;

  let data = blob && await bytesOf(blob);
  if (!data || (job.recompress && original && data.length >= original.length)) {
    data = original!;
    notes.push("kept-original");
  } else if (!output.removeMetadata && b) {
    const exif = readExif(b, source.kind);
    if (exif && keepsMetadata(output.format)) {
      data = addExif(data, output.format, uprightExif(exif), width, height, hasAlpha(pixels(image)));
    } else if (hasMetadata(b, source.kind)) notes.push("metadata-lost");
  }
  release(image);
  if (data.length === 0) throw new AppError("cant-write");
  return { blob: new Blob([data], { type: MIME[output.format] }), width, height, notes };
}

/** One picture in several versions, such as sizes or pieces. It is opened and edited only once. */
export async function writeVersions(
  { source, before, ops, output, versions }: Omit<ImageJob, "recompress"> & { versions: Op[][] }, progress: (value: number) => void,
): Promise<ImageResult[]> {
  const whole = await openEdited({ source, before: [...before, ...ops] });
  const results: ImageResult[] = [];
  for (const [i, edits] of versions.entries()) {
    let image = scaledCopy(whole, whole.canvas);
    for (const op of edits) image = await applyOp(image, op);
    results.push(await write(await backed(image, output), output));
    progress((i + 1) / versions.length);
  }
  release(whole);
  return results;
}

/** Several pictures on one. */
export async function writeComposition(
  { sources, composition, output }: { sources: EditedSource[]; composition: Composition; output: ImageOutput }, progress: (value: number) => void,
): Promise<ImageResult> {
  return write(await backed(await compose(sources, composition, (value) => progress(value * 0.9)), output), output);
}

export interface AnimationJob {
  sources: EditedSource[];
  /** One for each picture, all of the same size. */
  frames: Composition[];
  /** The frames in the order in which they are shown. One can come up more than once. */
  order: number[];
  /** How long each is shown, in milliseconds. */
  delay: number;
  /** 0 is forever, and -1 is not at all. */
  repeat: number;
}

async function reopen(frame: Blob): Promise<Surface> {
  const bitmap = await createImageBitmap(frame);
  const image = surface(bitmap.width, bitmap.height);
  image.ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return image;
}

/** Pictures that follow each other in a GIF. */
export async function writeAnimation({ sources, frames, order, delay, repeat }: AnimationJob, progress: (value: number) => void): Promise<Blob> {
  const writer = await gifWriter(repeat, 255);
  /** Frames that are shown again on the way back. Packed they are small, and a picture is opened only once. */
  const again = new Map<number, Blob>();
  for (const [i, at] of order.entries()) {
    // Only one frame is there at a time, so that long animations fit into the memory.
    const known = again.get(at);
    const image = known ? await reopen(known) : await compose(sources, frames[at]!);
    writer.add(pixels(image), delay);
    if (!known && order.includes(at, i + 1)) again.set(at, await image.canvas.convertToBlob({ type: MIME.png }));
    release(image);
    progress((i + 1) / order.length);
  }
  return new Blob([writer.end()], { type: MIME.gif });
}
