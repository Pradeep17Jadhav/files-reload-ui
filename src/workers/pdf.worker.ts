import type { PdfiumDocument } from "../engines/pdf/pdfium";
import type {
  CompressLevel, FormAnswers, MergePart, NewField, PageArea, PageImageOptions, PageLayout, PageNumberOptions, PageResize, PageSize, PdfDetails,
  PdfWatermarkOptions, PlannedPage, Takes,
} from "../engines/pdf/types";
import type { ImageSource } from "../engines/image/types";
import type { ComparedPair, ReportWords } from "../engines/pdf/compare";
import type { InvoiceWords } from "../engines/pdf/invoice";
import type { Invoice } from "../lib/invoice";
import type { PageWords } from "../engines/pdf/textLayer";
import type { Area } from "../lib/geometry";
import { countTo } from "../lib/lists";
import type { SheetLayout } from "../lib/sheets";
import { serve } from "./serve";

interface JobOnFile {
  file: Blob;
}
interface MergeJob {
  parts: MergePart[];
  order: [part: number, page: number][] | null;
  resize: PageResize[];
}

// Each engine is only downloaded by the first job that needs it.
const compress = () => import("../engines/pdf/compress");
const details = () => import("../engines/pdf/details");
const draw = () => import("../engines/pdf/draw");
const forms = () => import("../engines/pdf/forms");
const images = () => import("../engines/pdf/images");
const inspect = () => import("../engines/pdf/inspect");
const invoice = () => import("../engines/pdf/invoice");
const pages = () => import("../engines/pdf/pages");
const pdfium = () => import("../engines/pdf/pdfium");
const redact = () => import("../engines/pdf/redact");

/** The document that a page grid shows. Such a worker belongs to that grid alone. */
let shown: PdfiumDocument | undefined;

/** Everything that can be done to a PDF. The page calls these by name through `runPdf`, which knows their types from here. */
const jobs = serve({
  inspect: async ({ file, takes }: JobOnFile & { takes: Takes | null }) => (await inspect()).inspectPdf(file, takes),
  open: async ({ file }: JobOnFile) => {
    shown = await (await pdfium()).PdfiumDocument.open(file);
  },
  picture: async ({ page, width, size }: { page: number; width: number; size: PageSize }) => (await inspect()).pagePicture(shown!, page, width, size),

  merge: async ({ parts, order, resize }: MergeJob, { progress }) => (await pages()).mergeFiles(parts, order, resize, progress),
  fit: async ({ parts, order, resize, target }: MergeJob & { target: number }, { progress }) => {
    const joined = await (await pages()).mergeFiles(parts, order, resize, (value) => progress(value * 0.3));
    const { blob, notes } = await (await compress()).compressPdf(joined, "balanced", target, (value) => progress(0.3 + value * 0.7));
    // What was "kept" here is the joined file, which nobody has seen before.
    return { blob, notes: notes.filter((note) => note === "target-missed") };
  },
  split: async ({ file, groups }: JobOnFile & { groups: number[][] }, { progress }) => (await pages()).splitFile(file, groups, progress),
  arrange: async ({ file, plan, resize }: JobOnFile & { plan: PlannedPage[]; resize: PageResize[] }) => (await pages()).arrangePages(file, plan, resize),
  rotate: async ({ file, turn, pages: list }: JobOnFile & { turn: number; pages: number[] | null }) => (await pages()).rotatePages(file, turn, list),
  protect: async ({ file, password }: JobOnFile & { password: string }) => (await pages()).protectFile(file, password),
  unlock: async ({ file, password }: JobOnFile & { password: string }) => (await pages()).unlockFile(file, password),

  invoice: async ({ invoice: data, words, logo }: { invoice: Invoice; words: Omit<InvoiceWords, "page"> & { page: string }; logo: Blob | null }) =>
    (await invoice()).drawInvoice(data, { ...words, page: (n, total) => words.page.replace("{n}", String(n)).replace("{total}", String(total)) }, logo),
  numbers: async ({ file, options }: JobOnFile & { options: PageNumberOptions }) => (await draw()).addPageNumbers(file, options),
  watermark: async ({ file, options }: JobOnFile & { options: PdfWatermarkOptions }) => (await draw()).addWatermark(file, options),
  crop: async ({ file, area, pages: list }: JobOnFile & { area: Area; pages: number[] | null }) => (await draw()).cropPages(file, area, list),
  resize: async ({ file, resize }: JobOnFile & { resize: PageResize[] }) => (await draw()).resizePages(file, resize),
  sheets: async ({ file, paper, layout }: JobOnFile & { paper: PageSize; layout: SheetLayout }, { progress }) =>
    (await import("../engines/pdf/sheets")).pagesOnSheets(file, paper, layout, progress),
  stamp: async ({ file, picture, places }: JobOnFile & { picture: Blob; places: PageArea[] }) => (await draw()).stampPicture(file, picture, places),

  fromImages: async ({ sources, layout, resize }: { sources: ImageSource[]; layout: PageLayout; resize: PageResize[] }, { progress }) => {
    const file = await (await images()).imagesToPdf(sources, layout, progress);
    return resize.length ? (await draw()).resizePages(file, resize) : file;
  },
  toImages: async ({ file, options }: JobOnFile & { options: PageImageOptions }, { progress }) => (await images()).pdfToImages(file, options, progress),
  pictures: async ({ file, small }: JobOnFile & { small: boolean }, { progress }) =>
    (await import("../engines/pdf/pictures")).takePictures(file, small, progress),

  find: async ({ file, text }: JobOnFile & { text: string }) => {
    const onPages = await (await pdfium()).PdfiumDocument.use(file, (doc) => doc.find(text));
    return [...onPages, ...await (await redact()).findInNotes(file, text)];
  },
  words: async ({ file }: JobOnFile) => (await pdfium()).PdfiumDocument.use(file, (doc) => countTo(doc.pageCount).map((page) => doc.words(page))),
  textLayer: async ({ file, pages: list }: JobOnFile & { pages: PageWords[] }) => (await import("../engines/pdf/textLayer")).addTextLayer(file, list),
  compare: async ({ file, other }: JobOnFile & { other: Blob }, { progress }) => (await import("../engines/pdf/compare")).comparePdfs(file, other, progress),
  compareReport: async ({ file, other, pairs, words }: JobOnFile & { other: Blob; pairs: ComparedPair[]; words: ReportWords }, { progress }) =>
    (await import("../engines/pdf/compare")).compareReport(file, other, pairs, words, progress),
  redact: async ({ file, areas }: JobOnFile & { areas: PageArea[] }, { progress }) => (await redact()).redactPdf(file, areas, progress),
  form: async ({ file }: JobOnFile) => (await forms()).readForm(file),
  createForm: async ({ file, fields }: JobOnFile & { fields: NewField[] }) => (await import("../engines/pdf/createForm")).createForm(file, fields),
  fill: async ({ file, answers, fixed }: JobOnFile & { answers: FormAnswers; fixed: boolean }) => (await forms()).fillForm(file, answers, fixed),
  details: async ({ file }: JobOnFile) => (await details()).readDetails(file),
  setDetails: async ({ file, details: next }: JobOnFile & { details: PdfDetails | null }) => (await details()).writeDetails(file, next),

  compress: async ({ file, level, target }: JobOnFile & { level: CompressLevel; target: number | null }, { progress }) =>
    (await compress()).compressPdf(file, level, target, progress),
  repair: async ({ file }: JobOnFile) => (await import("../engines/pdf/repair")).repairPdf(file),
});
export type PdfJobs = typeof jobs;
