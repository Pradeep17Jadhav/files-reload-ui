import type { TraceOptions } from "../engines/image/trace";
import type { FoundCode } from "../engines/image/codes";
import type { Composition } from "../engines/image/compose";
import type { Sliders } from "../engines/image/look";
import { ALPHA_FORMATS, type EditedSource, type ImageInfo, type ImageOutput, type ImageResult, type ImageSource, type Op } from "../engines/image/types";
import type { AnimationJob } from "../engines/image/pipeline";
import type { PageLayout, PageResize, PageSize, PdfInfo, Takes } from "../engines/pdf/types";
import type { Area, Quad, Size } from "../lib/geometry";
import { Cache } from "../lib/cache";
import { keyOf } from "../lib/keyOf";
import { sum } from "../lib/numbers";
import { drawSvg } from "../lib/svg";
import { originOf, plainOrigin, type ImageOrigin, type WorkFile } from "../lib/workFiles";
import type { Language } from "../engines/ocr/languages";
import type { ReadPage } from "../engines/ocr/recognize";
import type { ImageJobs } from "./image.worker";
import type { OcrJobs } from "./ocr.worker";
import type { PdfJobs } from "./pdf.worker";
import { WorkerPool, type RunOptions } from "./pool";
import type { ZipJobs } from "./zip.worker";

/** The way from the page to the engines. Everything slow happens in workers, so that the page never stands still. */

const isPhone = () => window.matchMedia("(pointer: coarse)").matches;
const few = () => (isPhone() ? 1 : Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)));

const imageWorker = () => new Worker(new URL("./image.worker.ts", import.meta.url), { type: "module", name: "image" });
const pdfWorker = () => new Worker(new URL("./pdf.worker.ts", import.meta.url), { type: "module", name: "pdf" });
const zipWorker = () => new Worker(new URL("./zip.worker.ts", import.meta.url), { type: "module", name: "zip" });

const imagePool = new WorkerPool<ImageJobs>(imageWorker, few);
/** Previews have a worker of their own, so that they never wait for a batch. */
const previewPool = new WorkerPool<ImageJobs>(imageWorker, () => 1);
const pdfPool = new WorkerPool<PdfJobs>(pdfWorker, () => Math.min(2, few()));
/** Kept for a minute, since loading a language takes a moment. */
const ocrPool = new WorkerPool<OcrJobs>(() => new Worker(new URL("./ocr.worker.ts", import.meta.url), { type: "module", name: "ocr" }), few, 60_000);
const zipPool = new WorkerPool<ZipJobs>(zipWorker, () => 1, 1000);

/** How many pages can be read at the same time. */
export const readersAtOnce = few;

const isHeavy = (bytes: number) => bytes > 25_000_000;

/** Pictures the way the workers want them, and what moves there instead of being copied. */
export async function toSources(origins: readonly ImageOrigin[]): Promise<{ sources: ImageSource[]; transfer: Transferable[] }> {
  const sources = await Promise.all(origins.map(async ({ kind, file, page, svgWidth }): Promise<ImageSource> =>
    // Workers cannot read SVG. As an <img> it also cannot run scripts or load anything.
    kind === "svg" ? { data: await drawSvg(file, svgWidth), kind } : { data: file, kind, page }));
  return { sources, transfer: sources.flatMap(({ data }) => (data instanceof ImageBitmap ? [data] : [])) };
}

async function toSource(origin: ImageOrigin): Promise<{ source: ImageSource; transfer: Transferable[]; heavy: boolean }> {
  const { sources: [source], transfer } = await toSources([origin]);
  return { source: source!, transfer, heavy: isHeavy(origin.file.size) };
}

/** A job that only looks at the picture in a file, as it is there. */
const lookAt = <Name extends "inspect" | "faces" | "sheet" | "cutout" | "codes">(name: Name) =>
  async (work: WorkFile, run: RunOptions = {}): Promise<Awaited<ReturnType<ImageJobs[Name]>>> => {
    const { source, ...more } = await toSource(plainOrigin(work));
    return imagePool.run<Name>(name, source as Parameters<ImageJobs[Name]>[0], { ...run, ...more });
  };

type LookAt<Found> = (work: WorkFile, run?: RunOptions) => Promise<Found>;
export const inspectImage: LookAt<ImageInfo> = lookAt("inspect");
/** Faces in a picture, as parts of it. */
export const findFaces: LookAt<Area[]> = lookAt("faces");
/** The corners of a sheet of paper in a photo, or `null` when none was found. */
export const findSheet: LookAt<Quad | null> = lookAt("sheet");
/** What stands out in a picture, as white with an opacity. */
export const findCutout: LookAt<Blob> = lookAt("cutout");
/** The QR codes in a picture, with what they say. */
export const findCodes: LookAt<FoundCode[]> = lookAt("codes");

/** A picture as a drawing made of shapes (SVG). */
export async function traceImage(work: WorkFile, options: TraceOptions, run: RunOptions): Promise<Blob> {
  const { source, ...more } = await toSource(plainOrigin(work));
  return imagePool.run("trace", { source, options }, { ...run, ...more });
}

export interface ImageRequest {
  origin: ImageOrigin;
  ops: Op[];
  output: ImageOutput;
  recompress?: boolean;
}

/** Previews and results of the last few choices. Going back to one of them, or saving what the preview showed, does no work twice. */
const made = new Cache<ImageResult | Blob>(16, 48_000_000);
export const forgetMade = (): void => made.clear();

async function once<Made extends ImageResult | Blob>(key: string, make: () => Promise<Made>): Promise<Made> {
  const known = made.get(key);
  if (known) return known as Made;
  const result = await make();
  made.set(key, result, (result instanceof Blob ? result : result.blob).size);
  return result;
}

const outputOf = ({ origin, output }: Pick<ImageRequest, "origin" | "output">): ImageOutput => ({ ...output, removeMetadata: output.removeMetadata || origin.stripped });

/** Makes the picture the way it is saved. */
export const runImage = (request: ImageRequest, { preview, ...options }: RunOptions & { preview?: boolean } = {}): Promise<ImageResult> =>
  once(keyOf(["result", request]), async () => {
    const { origin, ops, recompress } = request;
    const { source, ...more } = await toSource(origin);
    return (preview ? previewPool : imagePool).run("process", { source, before: origin.ops, ops, recompress, output: outputOf(request) }, { ...options, ...more });
  });

/** What has to be behind a picture with clear parts. */
export const flatColor = ({ background, format }: ImageOutput): string | null => background ?? (ALPHA_FORMATS.includes(format) ? null : "#ffffff");

/** Longest side of a preview that is made while options change. Zoomed in, it can be more. */
export const PREVIEW_SIDE = 1000;
const previewKey = ({ origin, ops, output }: ImageRequest, side: number) => keyOf(["preview", origin, ops, flatColor(output), side]);

/** The picture after its edits, made small and fast. */
export const previewImage = (request: ImageRequest, options: RunOptions, side = PREVIEW_SIDE): Promise<Blob> => once(previewKey(request, side), async () => {
  const { origin, ops, output } = request;
  const { source, transfer } = await toSource(origin);
  const flat = flatColor(output);
  return previewPool.run("preview", {
    source, before: origin.ops, side, key: keyOf([origin, side]), ops: flat ? [...ops, { type: "flatten", color: flat }] : ops,
  }, { ...options, transfer, lenient: true });
});
/** Such a preview, if it was made a moment ago. */
export const knownPreview = (request: ImageRequest, side = PREVIEW_SIDE): Blob | null => (made.get(previewKey(request, side)) as Blob | undefined) ?? null;

/** Writes a picture after a quick edit, for tools that need a file. */
export async function writeEdited(work: WorkFile): Promise<WorkFile> {
  const { blob } = await runImage({
    origin: originOf(work), ops: [], output: { format: work.kind === "png" ? "png" : "jpg", quality: 100, background: null, removeMetadata: false, fast: true },
  });
  return { ...work, file: blob, size: blob.size, unwritten: false };
}

/** One picture in several versions, such as sizes. Each version has edits of its own after the shared ones. */
export async function runVersions(request: ImageRequest, versions: Op[][], options: RunOptions): Promise<ImageResult[]> {
  const { origin, ops } = request;
  const { source, ...more } = await toSource(origin);
  return imagePool.run("versions", { source, before: origin.ops, ops, output: outputOf(request), versions }, { ...options, ...more });
}

async function toEdited(origins: readonly ImageOrigin[]): Promise<{ sources: EditedSource[]; transfer: Transferable[]; heavy: boolean }> {
  const { sources, transfer } = await toSources(origins);
  return { sources: sources.map((source, i) => ({ source, before: origins[i]!.ops })), transfer, heavy: isHeavy(Math.max(...origins.map(({ file }) => file.size))) };
}

/** Several pictures on one, such as a collage. */
export async function runComposition(origins: readonly ImageOrigin[], composition: Composition, output: ImageOutput, options: RunOptions): Promise<ImageResult> {
  const { sources, ...more } = await toEdited(origins);
  return imagePool.run("compose", { sources, composition, output }, { ...options, ...more });
}

/** Pictures that follow each other in a GIF. */
export async function runAnimation(origins: readonly ImageOrigin[], job: Omit<AnimationJob, "sources">, options: RunOptions): Promise<Blob> {
  const { sources, ...more } = await toEdited(origins);
  return imagePool.run("animate", { sources, ...job }, { ...options, ...more });
}

/** The sliders that would make a photo better. */
export async function findLook(origin: ImageOrigin, options: RunOptions): Promise<Sliders> {
  const { source, ...more } = await toSource(origin);
  return imagePool.run("look", { source, before: origin.ops }, { ...options, ...more });
}

type PdfJobName = keyof PdfJobs & string;
type PdfInput<Name extends PdfJobName> = Parameters<PdfJobs[Name]>[0];
export type PdfResult<Name extends PdfJobName> = Awaited<ReturnType<PdfJobs[Name]>>;

/** Runs a job of `pdf.worker.ts`. `size` is only needed when the job is not about one `file`. */
export const runPdf = <Name extends PdfJobName>(name: Name, input: PdfInput<Name>, options: RunOptions & { size?: number } = {}): Promise<PdfResult<Name>> => {
  const { size = "file" in input ? (input.file as Blob).size : 0, ...rest } = options;
  return pdfPool.run(name, input, { ...rest, heavy: isHeavy(size) });
};

/** The pictures in some files as they are there, each on a page of its own. */
export async function picturesToPdf(works: readonly WorkFile[], { layout, resize = [] }: { layout: PageLayout; resize?: PageResize[] }, run: RunOptions = {}): Promise<Blob> {
  const { sources, transfer } = await toSources(works.map(plainOrigin));
  return runPdf("fromImages", { sources, layout, resize }, { ...run, transfer, size: sum(works.map(({ size }) => size)) });
}

/** Reads the words in a JPG or a PNG. */
export const readWords = (picture: Blob, size: Size, languages: Language[], options: RunOptions): Promise<ReadPage> => ocrPool.run("read", { picture, size, languages }, options);

export const inspectPdf = (file: Blob, takes: Takes | null = null): Promise<PdfInfo | null> => runPdf("inspect", { file, takes });

export const makeZip = (files: { name: string; input: Blob }[]): Promise<Blob> => zipPool.run("zip", files);

/** Pictures of the pages of one open PDF, the newest request first, since that is what is on screen. */
export class PdfPictures {
  private readonly pool = new WorkerPool<PdfJobs>(pdfWorker, () => 1, Infinity);
  private readonly opened: Promise<unknown>;
  private waiting: { page: number; width: number; size: PageSize; resolve(blob: Blob): void; reject(error: unknown): void }[] = [];
  private busy = false;
  /** Pages that were just seen, for going back to them. */
  private readonly drawn = new Cache<Blob>(40, 24_000_000);

  constructor(file: Blob) {
    this.opened = this.pool.run("open", { file });
    this.opened.catch(() => {});
  }

  get(page: number, width: number, size: PageSize): Promise<Blob> {
    const known = this.drawn.get(keyOf([page, width, size]));
    if (known) return Promise.resolve(known);
    return new Promise((resolve, reject) => {
      this.waiting.push({ page, width, size, resolve, reject });
      void this.work();
    });
  }

  /** A page that went out of view before its turn. */
  forget(page: number, width: number): void {
    this.waiting = this.waiting.filter((request) => request.page !== page || request.width !== width);
  }

  close(): void {
    this.waiting = [];
    this.drawn.clear();
    this.pool.close();
  }

  private async work(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.opened;
    } catch (error) {
      for (const { reject } of this.waiting.splice(0)) reject(error);
      this.busy = false;
      return;
    }
    for (let request; (request = this.waiting.pop()); ) {
      const { page, width, size, resolve, reject } = request;
      await this.pool.run("picture", { page, width, size }).then((picture) => {
        this.drawn.set(keyOf([page, width, size]), picture, picture.size);
        resolve(picture);
      }, reject);
    }
    this.busy = false;
  }
}
