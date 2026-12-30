import type { ImageSource } from "../engines/image/types";
import type {
  CompressLevel, CropArea, MergePart, PageImageOptions, PageLayout, PageNumberOptions, PageResize, PdfWatermarkOptions, PlannedPage,
} from "../engines/pdf/types";
import type { PdfiumDocument } from "../engines/pdf/pdfium";
import { serve } from "./serve";

// Each engine is only downloaded by the first job that needs it.
const pages = () => import("../engines/pdf/pages");
const draw = () => import("../engines/pdf/draw");
const images = () => import("../engines/pdf/images");
const inspect = () => import("../engines/pdf/inspect");

/** The document that a page grid shows. Such a worker belongs to that grid alone. */
let shown: PdfiumDocument | undefined;

serve({
  inspect: async ({ file, allowProtected }: { file: Blob; allowProtected: boolean }) => (await inspect()).inspectPdf(file, allowProtected),
  open: async (file: Blob) => {
    const { PdfiumDocument } = await import("../engines/pdf/pdfium");
    shown = await PdfiumDocument.open(new Uint8Array(await file.arrayBuffer()));
  },
  picture: async ({ page, width, size }: { page: number; width: number; size: { width: number; height: number } }) =>
    (await inspect()).pagePicture(shown!, page, width, size),
  merge: async ({ parts, resize }: { parts: MergePart[]; resize: PageResize[] }, { progress }) =>
    (await pages()).mergeFiles(parts, resize, progress),
  split: async ({ file, groups }: { file: Blob; groups: number[][] }, { progress }) => (await pages()).splitFile(file, groups, progress),
  arrange: async ({ file, plan, resize }: { file: Blob; plan: PlannedPage[]; resize: PageResize[] }) =>
    (await pages()).arrangePages(file, plan, resize),
  rotate: async ({ file, turn, pages: list }: { file: Blob; turn: number; pages: number[] | null }) =>
    (await pages()).rotatePages(file, turn, list),
  protect: async ({ file, password }: { file: Blob; password: string }) => (await pages()).protectFile(file, password),
  unlock: async ({ file, password }: { file: Blob; password: string }) => (await pages()).unlockFile(file, password),
  numbers: async ({ file, options }: { file: Blob; options: PageNumberOptions }) => (await draw()).addPageNumbers(file, options),
  watermark: async ({ file, options }: { file: Blob; options: PdfWatermarkOptions }) => (await draw()).addWatermark(file, options),
  crop: async ({ file, area, pages: list }: { file: Blob; area: CropArea; pages: number[] | null }) =>
    (await draw()).cropPages(file, area, list),
  fromImages: async ({ sources, layout, resize }: { sources: ImageSource[]; layout: PageLayout; resize: PageResize[] }, { progress }) => {
    const file = await (await images()).imagesToPdf(sources, layout, progress);
    return resize.length ? (await draw()).resizePages(file, resize) : file;
  },
  toImages: async ({ file, options }: { file: Blob; options: PageImageOptions }, { progress }) =>
    (await images()).pdfToImages(file, options, progress),
  compress: async ({ file, level, target }: { file: Blob; level: CompressLevel; target: number | null }, { progress }) =>
    (await import("../engines/pdf/compress")).compressPdf(file, level, target, progress),
});
