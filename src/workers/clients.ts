import type { ImageInfo, ImageOutput, ImageResult, ImageSource, Op } from "../engines/image/types";
import type { PageSize, PdfInfo, Takes } from "../engines/pdf/types";
import type { Area } from "../lib/geometry";
import { drawSvg } from "../lib/svg";
import { plainOrigin, type ImageOrigin, type WorkFile } from "../lib/workFiles";
import type { ImageJobs } from "./image.worker";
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
const zipPool = new WorkerPool<ZipJobs>(zipWorker, () => 1, 1000);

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

export async function inspectImage(work: WorkFile): Promise<ImageInfo> {
  const { source, ...options } = await toSource(plainOrigin(work));
  return imagePool.run("inspect", source, options);
}

/** Faces in a picture, as parts of it. */
export async function findFaces(work: WorkFile, { signal }: { signal: AbortSignal }): Promise<Area[]> {
  const { source, ...options } = await toSource(plainOrigin(work));
  return imagePool.run("faces", source, { ...options, signal });
}

export interface ImageRequest {
  origin: ImageOrigin;
  ops: Op[];
  output: ImageOutput;
  recompress?: boolean;
  previewSize?: number;
}

export async function runImage({ origin, ops, output, recompress, previewSize }: ImageRequest, options: RunOptions & { preview?: boolean } = {}): Promise<ImageResult> {
  const { source, ...more } = await toSource(origin);
  const job = {
    source, recompress, previewSize, ops: [...origin.ops, ...ops], output: { ...output, removeMetadata: output.removeMetadata || origin.stripped },
  };
  return (options.preview ? previewPool : imagePool).run("process", job, { ...options, ...more });
}

type PdfJobName = keyof PdfJobs & string;
type PdfInput<Name extends PdfJobName> = Parameters<PdfJobs[Name]>[0];
export type PdfResult<Name extends PdfJobName> = Awaited<ReturnType<PdfJobs[Name]>>;

/** Runs a job of `pdf.worker.ts`. `size` is only needed when the job is not about one `file`. */
export const runPdf = <Name extends PdfJobName>(name: Name, input: PdfInput<Name>, options: RunOptions & { size?: number } = {}): Promise<PdfResult<Name>> => {
  const { size = "file" in input ? (input.file as Blob).size : 0, ...rest } = options;
  return pdfPool.run(name, input, { ...rest, heavy: isHeavy(size) });
};

export const inspectPdf = (file: Blob, takes: Takes | null = null): Promise<PdfInfo | null> => runPdf("inspect", { file, takes });

export const makeZip = (files: { name: string; input: Blob }[]): Promise<Blob> => zipPool.run("zip", files);

/** Pictures of the pages of one open PDF, the newest request first, since that is what is on screen. */
export class PdfPictures {
  private readonly pool = new WorkerPool<PdfJobs>(pdfWorker, () => 1, Infinity);
  private readonly opened: Promise<unknown>;
  private waiting: { page: number; width: number; size: PageSize; resolve(blob: Blob): void; reject(error: unknown): void }[] = [];
  private busy = false;

  constructor(file: Blob) {
    this.opened = this.pool.run("open", { file });
    this.opened.catch(() => {});
  }

  get(page: number, width: number, size: PageSize): Promise<Blob> {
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
    this.pool.close();
  }

  private async work(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.opened;
    } catch {
      this.busy = false;
      return;
    }
    for (let request; (request = this.waiting.pop()); ) {
      const { page, width, size, resolve, reject } = request;
      await this.pool.run("picture", { page, width, size }).then(resolve, reject);
    }
    this.busy = false;
  }
}
