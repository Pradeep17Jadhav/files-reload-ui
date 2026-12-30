import type { Entry } from "../../components/workspace/entries";
import type { RunContext } from "../../components/workspace/useRun";
import type { Language } from "../../engines/ocr/languages";
import type { PageWords } from "../../engines/pdf/textLayer";
import type { PageLayout, PageSize, PageWord } from "../../engines/pdf/types";
import { limited } from "../../lib/limited";
import { countTo } from "../../lib/lists";
import { plainOrigin } from "../../lib/workFiles";
import { inspectPdf, readersAtOnce, readWords, runPdf, toSources } from "../../workers/clients";

/** Pages with at least so many words have their text already. A scan can have a few, such as a stamp from the scanner. */
const ENOUGH = 8;
/** What the engine reads best. More takes longer and is not better. */
const DPI = 300;
const MAX_PIXELS = 12_000_000;
const PICTURE_PAGE: PageLayout = { paper: "image", orientation: "auto", margin: 0, fit: "contain" };

export interface ReadFile {
  /** The file as a PDF, still without the words. */
  file: Blob;
  /** The words of the pages that were read. */
  pages: PageWords[];
  /** The text of all pages, also of those that had it already. */
  text: string;
  /** Pages that had their text already. */
  skipped: number;
  /** Pages where the engine was not sure, from 0. */
  unsure: number[];
}

const asText = (words: readonly PageWord[]): string =>
  words.reduce((text, { text: word, line }, i) => text + (i ? (words[i - 1]!.line === line ? " " : "\n") : "") + word, "");

const sharpness = ({ width, height }: PageSize) => Math.min(DPI, 72 * Math.sqrt(MAX_PIXELS / (width * height)));

async function asPdf({ work, pdf }: Entry, signal: AbortSignal): Promise<{ file: Blob; sizes: PageSize[] }> {
  if (pdf) return { file: work.file, sizes: pdf.sizes };
  const { sources, transfer } = await toSources([plainOrigin(work)]);
  const file = await runPdf("fromImages", { sources, layout: PICTURE_PAGE, resize: [] }, { signal, transfer, size: work.size });
  return { file, sizes: (await inspectPdf(file))!.sizes };
}

/** Reads every page that has no text yet. */
export async function readFile(entry: Entry, languages: Language[], { signal, onProgress }: RunContext): Promise<ReadFile> {
  const { file, sizes } = await asPdf(entry, signal);
  const known = await runPdf("words", { file }, { signal });
  const missing = countTo(sizes.length).filter((page) => known[page]!.length < ENOUGH);
  const portions = new Float64Array(missing.length);
  const report = (i: number, value: number) => {
    portions[i] = value;
    onProgress(0.98 * (portions.reduce((all, one) => all + one, 0) / missing.length));
  };
  const read = await limited(missing, readersAtOnce(), async (page, i) => {
    const { images: [picture] } = await runPdf("toImages", { file, options: { pages: [page], format: "jpg", dpi: sharpness(sizes[page]!), quality: 92 } }, { signal });
    report(i, 0.1);
    const found = await readWords(picture!.blob, picture!, languages, { signal, onProgress: (value) => report(i, 0.1 + value * 0.9) });
    report(i, 1);
    // Words that are text already would be there twice.
    const isNew = ({ x, y, width, height }: PageWord | (typeof found.words)[number]) =>
      !known[page]!.some((word) => word.x < x + width / 2 && word.x + word.width > x + width / 2 && word.y < y + height / 2 && word.y + word.height > y + height / 2);
    return { ...found, page, words: found.words.filter(isNew) };
  });
  const texts = known.map(asText);
  for (const { page, text } of read) if (text) texts[page] = text;
  return {
    file, pages: read, text: texts.filter(Boolean).join("\n\n"), skipped: sizes.length - missing.length,
    unsure: read.filter(({ words, confidence }) => words.length > 0 && confidence < 70).map(({ page }) => page),
  };
}
