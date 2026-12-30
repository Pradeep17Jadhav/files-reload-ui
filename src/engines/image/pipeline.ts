import { bytesOf } from "../../lib/blobs";
import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { scaledSize, scaleToSide } from "../../lib/geometry";
import { fromPixels, hasAlpha, pixels, release, surface, type Surface } from "./canvas";
import { decode } from "./decode";
import { encode } from "./encode";
import { drawFrames, gifWriter, readGif } from "./gif";
import {
  addExif, hasMetadata, isAnimatedGif, isAnimatedPngOrWebp, isWideColor, keepsMetadata, readExif, stripMetadata,
  stripsWithoutLoss, uprightExif,
} from "./metadata";
import { applyOp, resizeTo, scaleOp } from "./ops";
import { ALPHA_FORMATS, LOSSY_FORMATS, type ImageInfo, type ImageJob, type ImageNote, type ImageResult, type ImageSource, type Op } from "./types";

const PREVIEW_SIDE = 1000;

/** Kinds that have no metadata, or whose metadata can be cut out. The rest has to be written again to lose it. */
const canStayAsIs = (kind: ImageSource["kind"]) => kind !== "tiff" && kind !== "avif";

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

async function shrink(image: Surface, side: number): Promise<{ image: Surface; scale: number }> {
  const scale = scaleToSide(image.canvas, side);
  return { image: await resizeTo(image, scaledSize(image.canvas, scale)), scale };
}

export async function inspectImage(source: ImageSource): Promise<ImageInfo> {
  const b = await sourceBytes(source);
  const decoded = await decode(source);
  const { width, height } = decoded.image.canvas;
  // The browser's own scaling is much faster than ours, and good enough to look at.
  const scale = scaleToSide({ width, height }, PREVIEW_SIDE);
  const image = surface(width * scale, height * scale);
  image.ctx.drawImage(decoded.image.canvas, 0, 0, image.canvas.width, image.canvas.height);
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

/** Finds the best quality that fits, then makes the picture smaller if even a low quality does not. */
async function encodeToTarget(
  image: Surface, job: ImageJob, target: number, progress: (value: number) => void,
): Promise<{ blob: Blob; image: Surface; scaled: boolean }> {
  const { format, allowSmaller, icoSizes } = job.output;
  const lossy = LOSSY_FORMATS.includes(format);
  let current = image;
  let data = pixels(current);
  let scaled = false;
  for (let round = 0; ; round++) {
    let best: Blob | null = null;
    let smallest: Blob | null = null;
    let low = 30;
    let high = lossy ? 95 : 30;
    while (low <= high) {
      const quality = lossy ? Math.round((low + high) / 2) : 100;
      const blob = await encode(current, data, format, { quality, icoSizes });
      if (!smallest || blob.size < smallest.size) smallest = blob;
      if (blob.size <= target) {
        best = blob;
        low = quality + 1;
      } else high = quality - 1;
      if (!lossy) break;
      progress(Math.min(0.95, 0.3 + round * 0.1 + (1 - (high - low) / 65) * 0.1));
    }
    if (best) return { blob: best, image: current, scaled };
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

export async function processImage(job: ImageJob, progress: (value: number) => void = () => {}): Promise<ImageResult> {
  const { source, output } = job;
  const b = await sourceBytes(source);
  const notes = sourceNotes(b, source);
  const sameFormat = source.kind === output.format;

  // Nothing to draw: the original goes through as it is, at most without its metadata.
  if (b && sameFormat && !job.ops.length && !job.recompress && !job.previewSize && (!output.removeMetadata || canStayAsIs(source.kind))) {
    const { image } = await decode(source); // A damaged file must not pass as a result.
    const { width, height } = image.canvas;
    release(image);
    const strip = output.removeMetadata && hasMetadata(b, source.kind);
    const data = strip ? stripMetadata(b, source.kind) : (b as Uint8Array<ArrayBuffer>);
    return { blob: new Blob([data], { type: MIME[output.format] }), width, height, notes: ["untouched"] };
  }

  const moves = b && source.kind === "gif" && isAnimatedGif(b);
  if (moves && sameFormat && !job.previewSize) return animate(b, job, notes, progress);
  if (moves && !sameFormat) notes.push("first-frame");

  let { image } = await decode(source);
  progress(0.15);
  let ops = job.ops;
  if (job.previewSize) {
    const small = await shrink(image, job.previewSize);
    image = small.image;
    ops = ops.map((op) => scaleOp(op, small.scale));
  }
  for (const op of ops) image = await applyOp(image, op);
  progress(0.3);

  const needsBackground = !ALPHA_FORMATS.includes(output.format);
  if (needsBackground || output.background) image = await applyOp(image, { type: "flatten", color: output.background ?? "#ffffff" });

  if (job.previewSize) {
    const blob = await image.canvas.convertToBlob({ type: MIME.png });
    const result = { blob, width: image.canvas.width, height: image.canvas.height, notes };
    release(image);
    return result;
  }

  let blob: Blob;
  if (output.targetBytes && b && sameFormat && !job.ops.length && b.length <= output.targetBytes) {
    blob = new Blob([b as Uint8Array<ArrayBuffer>]);
    notes.push("kept-original");
  } else if (output.targetBytes) {
    // Kept metadata counts towards the limit too.
    const exif = b && !output.removeMetadata ? (readExif(b, source.kind)?.length ?? 0) + 64 : 0;
    const fitted = await encodeToTarget(image, job, Math.max(1, output.targetBytes - exif), progress);
    ({ blob, image } = fitted);
    if (blob.size > output.targetBytes) notes.push("target-missed");
    else if (fitted.scaled) notes.push("target-scaled");
  } else {
    blob = await encode(image, pixels(image), output.format, { quality: output.quality, icoSizes: output.icoSizes });
    if (job.recompress && output.format === "png") notes.push("png-lossless");
  }
  const { width, height } = image.canvas;

  let data = await bytesOf(blob);
  const kept = job.recompress && b && sameFormat && !job.ops.length && data.length >= b.length;
  if (kept || notes.includes("kept-original")) {
    data = output.removeMetadata && stripsWithoutLoss(source.kind) ? stripMetadata(b!, source.kind) : (b as Uint8Array<ArrayBuffer>);
    if (!notes.includes("kept-original")) notes.push("kept-original");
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
