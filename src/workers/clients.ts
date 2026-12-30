import type { ImageInfo, ImageJob, ImageOutput, ImageResult, ImageSource, Op } from "../engines/image/types";
import type { PageSize, PdfInfo } from "../engines/pdf/types";
import type { ImageOrigin, WorkFile } from "../components/workspace/files";
import { drawSvg } from "../lib/svg";
import { WorkerPool, type RunOptions } from "./pool";

const isPhone = () => window.matchMedia("(pointer: coarse)").matches;
const few = () => (isPhone() ? 1 : Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)));

const imageWorker = () => new Worker(new URL("./image.worker.ts", import.meta.url), { type: "module", name: "image" });
const pdfWorker = () => new Worker(new URL("./pdf.worker.ts", import.meta.url), { type: "module", name: "pdf" });
const zipWorker = () => new Worker(new URL("./zip.worker.ts", import.meta.url), { type: "module", name: "zip" });

const imagePool = new WorkerPool(imageWorker, few);
/** Previews have a worker of their own, so that they never wait for a batch. */
const previewPool = new WorkerPool(imageWorker, () => 1);
const pdfPool = new WorkerPool(pdfWorker, () => Math.min(2, few()));
const zipPool = new WorkerPool(zipWorker, () => 1, 1000);

const HEAVY_BYTES = 25_000_000;

export async function toSource(origin: ImageOrigin): Promise<{ source: ImageSource; transfer: Transferable[] }> {
  if (origin.kind !== "svg") return { source: { data: origin.file, kind: origin.kind, page: origin.page }, transfer: [] };
  // Workers cannot read SVG. As an <img> it also cannot run scripts or load anything.
  const bitmap = await drawSvg(origin.file, origin.svgWidth);
  return { source: { data: bitmap, kind: "svg" }, transfer: [bitmap] };
}

export async function inspectImage(work: WorkFile): Promise<ImageInfo> {
  const { source, transfer } = await toSource(plainOrigin(work));
  return imagePool.run("inspect", source, { transfer, heavy: work.size > HEAVY_BYTES });
}

/** The file as it is, without the edits that led to it. */
export const plainOrigin = (work: WorkFile): ImageOrigin => ({
  file: work.file, kind: work.kind as ImageOrigin["kind"], page: work.page, svgWidth: work.svgWidth, ops: [], stripped: false,
});

export interface ImageRequest {
  origin: ImageOrigin;
  ops: Op[];
  output: ImageOutput;
  recompress?: boolean;
  previewSize?: number;
}

export async function runImage(request: ImageRequest, options: RunOptions & { preview?: boolean } = {}): Promise<ImageResult> {
  const { origin } = request;
  const { source, transfer } = await toSource(origin);
  const job: ImageJob = {
    source,
    ops: [...origin.ops, ...request.ops],
    output: { ...request.output, removeMetadata: request.output.removeMetadata || origin.stripped },
    recompress: request.recompress,
    previewSize: request.previewSize,
  };
  const pool = options.preview ? previewPool : imagePool;
  return pool.run("process", job, { ...options, transfer, heavy: origin.file.size > HEAVY_BYTES });
}

export const runPdf = <T,>(method: string, input: unknown, options: RunOptions & { size?: number } = {}): Promise<T> =>
  pdfPool.run<T>(method, input, { ...options, heavy: (options.size ?? 0) > HEAVY_BYTES });

export const inspectPdf = (file: Blob, allowProtected: boolean): Promise<PdfInfo | null> =>
  runPdf("inspect", { file, allowProtected }, { size: file.size });

export const makeZip = (files: { name: string; input: Blob }[]): Promise<Blob> => zipPool.run("zip", files);

/** Pictures of the pages of one open PDF, the newest request first, since that is what is on screen. */
export class PdfPictures {
  private readonly pool = new WorkerPool(pdfWorker, () => 1, Infinity);
  private readonly opened: Promise<unknown>;
  private waiting: { page: number; width: number; size: PageSize; resolve(blob: Blob): void; reject(error: unknown): void }[] = [];
  private busy = false;

  constructor(file: Blob) {
    this.opened = this.pool.run("open", file);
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
      await this.pool.run<Blob>("picture", { page, width, size }).then(resolve, reject);
    }
    this.busy = false;
  }
}
