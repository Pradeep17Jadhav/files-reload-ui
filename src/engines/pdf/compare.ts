import { PDFDocument, StandardFonts, type PDFPage } from "@cantoo/pdf-lib";
import { matches } from "../../lib/diff";
import { scaledSize, type Area } from "../../lib/geometry";
import { countTo } from "../../lib/lists";
import { clamp } from "../../lib/numbers";
import { canWrite, embedPicture, hexColor, savePdf, textPicture } from "./document";
import { pagePicture } from "./inspect";
import { PdfiumDocument } from "./pdfium";
import type { PageSize, PageWord } from "./types";

/** A page of the older file beside the one of the newer file that it became. One of them can be missing. */
export interface ComparedPair {
  older: number | null;
  newer: number | null;
  /** Places on the older page whose words are gone. */
  removed: Area[];
  /** Places on the newer page with new words. */
  added: Area[];
  /** Places where something else looks different, the same on both pages. */
  looks: Area[];
}
export interface Comparison {
  pairs: ComparedPair[];
  words: { removed: number; added: number };
}

interface Page {
  words: PageWord[];
  size: PageSize;
  /** How often each word is there. */
  bag: Map<string, number>;
  /** The page as a tiny gray picture, for pages without words. */
  thumb: Uint8Array;
}
const THUMB = 24;
/** The width of the pictures that are compared. */
const WIDTH = 640;
/** Differences are gathered in squares of so many pixels. */
const CELL = 8;
/** Colors closer than this are the same, since pictures are often stored with small losses. */
const TOLERANCE = 56;

/** The same letters can be stored in several ways, such as ﬁ and fi. */
const plain = (word: string) => word.normalize("NFKC");

export const comparePdfs = (older: Blob, newer: Blob, progress: (value: number) => void): Promise<Comparison> =>
  PdfiumDocument.use(older, (a) => PdfiumDocument.use(newer, (b) => {
    const [before, after] = [readPages(a), readPages(b)];
    progress(0.3);
    const pairs = pairPages(before, after).map(([left, right]): ComparedPair => ({ older: left, newer: right, removed: [], added: [], looks: [] }));
    const same = compareWords(before, after);
    for (const pair of pairs) {
      if (pair.older !== null) pair.removed = joinWords(before[pair.older]!.words.filter((word) => !same.has(word)));
      if (pair.newer !== null) pair.added = joinWords(after[pair.newer]!.words.filter((word) => !same.has(word)));
    }
    pairs.forEach((pair, i) => {
      if (pair.older !== null && pair.newer !== null) {
        const [left, right] = [before[pair.older]!, after[pair.newer]!];
        if (isLike(left.size, right.size)) pair.looks = compareLooks(a, b, pair.older, pair.newer, left, right, same);
      }
      progress(0.3 + (0.7 * (i + 1)) / pairs.length);
    });
    const count = (pages: Page[]) => pages.reduce((all, { words }) => all + words.filter((word) => !same.has(word)).length, 0);
    return { pairs, words: { removed: count(before), added: count(after) } };
  }));

function readPages(doc: PdfiumDocument): Page[] {
  return doc.sizes().map((size, index) => {
    const words = doc.words(index);
    const bag = new Map<string, number>();
    for (const { text } of words) bag.set(plain(text), (bag.get(plain(text)) ?? 0) + 1);
    const { data } = doc.render(index, THUMB, THUMB);
    return { words, size, bag, thumb: Uint8Array.from({ length: THUMB * THUMB }, (_, i) => (data[i * 4]! + data[i * 4 + 1]! + data[i * 4 + 2]!) / 3) };
  });
}

const isLike = (a: PageSize, b: PageSize) => Math.abs(a.width - b.width) < 3 && Math.abs(a.height - b.height) < 3;

/** From 0 to 1. */
function likeness(a: Page, b: Page): number {
  if (a.words.length < 5 && b.words.length < 5) {
    const off = a.thumb.reduce((all, value, i) => all + Math.abs(value - b.thumb[i]!), 0) / a.thumb.length;
    return clamp(1 - off / 40, 0, 1);
  }
  let both = 0;
  for (const [word, count] of a.bag) both += Math.min(count, b.bag.get(word) ?? 0);
  return (2 * both) / (a.words.length + b.words.length);
}

/** Says which page became which, also when pages were put in or taken out. */
function pairPages(a: Page[], b: Page[]): [number | null, number | null][] {
  /** Pages that share less than this are rather one page gone and another one new. */
  const LEAST = 0.25;
  const wide = b.length + 1;
  const best = new Float64Array((a.length + 1) * wide);
  const like = new Float32Array(a.length * b.length);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const score = (like[i * b.length + j] = likeness(a[i]!, b[j]!));
      best[i * wide + j] = Math.max(best[(i + 1) * wide + j]!, best[i * wide + j + 1]!, best[(i + 1) * wide + j + 1]! + Math.max(0, score - LEAST));
    }
  }
  const pairs: [number | null, number | null][] = [];
  let [gone, fresh]: [number[], number[]] = [[], []];
  const flush = () => {
    // Pages between two that stayed are most likely each other, written anew.
    countTo(Math.max(gone.length, fresh.length)).forEach((k) => pairs.push([gone[k] ?? null, fresh[k] ?? null]));
    [gone, fresh] = [[], []];
  };
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    const score = i < a.length && j < b.length ? like[i * b.length + j]! : 0;
    if (score > LEAST && best[i * wide + j]! <= best[(i + 1) * wide + j + 1]! + score - LEAST + 1e-9) {
      flush();
      pairs.push([i++, j++]);
    } else if (j >= b.length || (i < a.length && best[(i + 1) * wide + j]! >= best[i * wide + j + 1]!)) gone.push(i++);
    else fresh.push(j++);
  }
  flush();
  return pairs;
}

/** Each word that stayed, with the one it became or came from. The files are read as a whole, since text moves from page to page. */
function compareWords(before: Page[], after: Page[]): Map<PageWord, PageWord> {
  const [a, b] = [before.flatMap(({ words }) => words), after.flatMap(({ words }) => words)];
  const same = new Map<PageWord, PageWord>();
  for (const [i, j] of matches(a.map(({ text }) => plain(text)), b.map(({ text }) => plain(text)))) {
    same.set(a[i]!, b[j]!);
    same.set(b[j]!, a[i]!);
  }
  return same;
}

/** Words beside each other on a line become one place. */
function joinWords(words: PageWord[]): Area[] {
  const areas: (Area & { line: number })[] = [];
  for (const { line, x, y, width, height } of words) {
    const last = areas.at(-1);
    const gap = last ? x - last.x - last.width : 0;
    if (last?.line === line && gap > -0.005 && gap < 0.03) Object.assign(last, around(last, { x, y, width, height }));
    else areas.push({ line, x, y, width, height });
  }
  return areas.map(({ x, y, width, height }) => ({ x, y, width, height }));
}

function around(a: Area, b: Area): Area {
  const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
}

/** Pictures, lines and colors that differ. Words that moved or changed are left out, since they were compared as text. */
function compareLooks(a: PdfiumDocument, b: PdfiumDocument, older: number, newer: number, left: Page, right: Page, same: Map<PageWord, PageWord>): Area[] {
  const { width, height } = scaledSize(left.size, WIDTH / left.size.width);
  const [one, two] = [a.render(older, width, height).data, b.render(newer, width, height).data];
  const [wide, high] = [Math.ceil(width / CELL), Math.ceil(height / CELL)];
  const cells = new Uint16Array(wide * high);
  /** Whether a pixel has nothing like it in the other picture, there or right beside it. */
  const isNew = (from: Uint8ClampedArray, to: Uint8ClampedArray, x: number, y: number) => {
    const at = (y * width + x) * 4;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [nx, ny] = [clamp(x + dx, 0, width - 1), clamp(y + dy, 0, height - 1)];
        const other = (ny * width + nx) * 4;
        if (Math.max(Math.abs(from[at]! - to[other]!), Math.abs(from[at + 1]! - to[other + 1]!), Math.abs(from[at + 2]! - to[other + 2]!)) <= TOLERANCE) return false;
      }
    }
    return true;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      if (one[at] === two[at] && one[at + 1] === two[at + 1] && one[at + 2] === two[at + 2]) continue;
      if (isNew(one, two, x, y) || isNew(two, one, x, y)) cells[((y / CELL) | 0) * wide + ((x / CELL) | 0)]!++;
    }
  }
  const stayed = (word: PageWord) => {
    const other = same.get(word);
    return !!other && Math.abs(other.x - word.x) < 0.003 && Math.abs(other.y - word.y) < 0.003;
  };
  for (const word of [...left.words, ...right.words]) {
    if (stayed(word)) continue;
    const [x1, x2] = [word.x * width - 3, (word.x + word.width) * width + 3];
    const [y1, y2] = [word.y * height - 3, (word.y + word.height) * height + 3];
    for (let y = Math.max(0, (y1 / CELL) | 0); y <= Math.min(high - 1, y2 / CELL); y++) {
      for (let x = Math.max(0, (x1 / CELL) | 0); x <= Math.min(wide - 1, x2 / CELL); x++) cells[y * wide + x] = 0;
    }
  }
  return joinCells(cells, wide, high).map(({ x, y, width: w, height: h }) => {
    const [px, py] = [(x * CELL) / width, (y * CELL) / height];
    return { x: px, y: py, width: Math.min(1 - px, (w * CELL) / width), height: Math.min(1 - py, (h * CELL) / height) };
  });
}

/** Squares with differences that are close to each other become one place, in squares. */
function joinCells(cells: Uint16Array, wide: number, high: number): Area[] {
  const LEAST = 3;
  const NEAR = 2;
  const areas: Area[] = [];
  for (let start = 0; start < cells.length; start++) {
    if (cells[start]! < LEAST) continue;
    let area: Area = { x: start % wide, y: (start / wide) | 0, width: 1, height: 1 };
    let pixels = 0;
    const waiting = [start];
    pixels += cells[start]!;
    cells[start] = 0;
    for (let at; (at = waiting.pop()) !== undefined; ) {
      const [x, y] = [at % wide, (at / wide) | 0];
      area = around(area, { x, y, width: 1, height: 1 });
      for (let ny = Math.max(0, y - NEAR); ny <= Math.min(high - 1, y + NEAR); ny++) {
        for (let nx = Math.max(0, x - NEAR); nx <= Math.min(wide - 1, x + NEAR); nx++) {
          const next = ny * wide + nx;
          if (cells[next]! < LEAST) continue;
          pixels += cells[next]!;
          cells[next] = 0;
          waiting.push(next);
        }
      }
    }
    if (pixels >= 8) areas.push(area);
  }
  return areas;
}

/** What each kind of place looks like, here and on the page. */
export const MARKS = { removed: "#d32f2f", added: "#2e7d32", looks: "#b26a00" } as const;

export interface ReportWords {
  /** Over the older and over the newer page. */
  titles: [string, string];
  /** What the colors mean. */
  legend: Record<keyof typeof MARKS, string>;
}

const [PAPER_WIDTH, PAPER_HEIGHT, EDGE, HEAD] = [842, 595, 24, 52];

/** A PDF to print or send: each pair of pages beside each other, with the differences marked. */
export async function compareReport(older: Blob, newer: Blob, pairs: ComparedPair[], { titles, legend }: ReportWords, progress: (value: number) => void): Promise<Blob> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const write = async (page: PDFPage, text: string, x: number, y: number, size: number, width: number, color = "#202020") => {
    if (canWrite(font, text)) {
      page.drawText(text, { x, y, font, size: Math.min(size, (size * width) / font.widthOfTextAtSize(text, size)), color: hexColor(color) });
      return;
    }
    const picture = await embedPicture(doc, await textPicture(text, color));
    const height = Math.min(size * 1.4, (width * picture.height) / picture.width);
    page.drawImage(picture, { x, y: y - height * 0.25, height, width: (height * picture.width) / picture.height });
  };
  const half = (PAPER_WIDTH - 3 * EDGE) / 2;
  await PdfiumDocument.use(older, (a) => PdfiumDocument.use(newer, async (b) => {
    const sources = [{ from: a, sizes: a.sizes() }, { from: b, sizes: b.sizes() }] as const;
    for (const [i, pair] of pairs.entries()) {
      const paper = doc.addPage([PAPER_WIDTH, PAPER_HEIGHT]);
      let x = EDGE;
      for (const kind of ["removed", "added", "looks"] as const) {
        paper.drawRectangle({ x, y: PAPER_HEIGHT - 26, width: 10, height: 10, color: hexColor(MARKS[kind]), opacity: 0.35, borderColor: hexColor(MARKS[kind]), borderWidth: 1 });
        await write(paper, legend[kind], x + 15, PAPER_HEIGHT - 24, 9, 200);
        x += 25 + font.widthOfTextAtSize(canWrite(font, legend[kind]) ? legend[kind] : "x".repeat(legend[kind].length), 9);
      }
      for (const [side, number] of [pair.older, pair.newer].entries()) {
        if (number === null) continue;
        const { from, sizes } = sources[side]!;
        const left = EDGE + side * (half + EDGE);
        await write(paper, `${titles[side]!} (${number + 1})`, left, PAPER_HEIGHT - 44, 9, half);
        const size = sizes[number]!;
        const scale = Math.min(half / size.width, (PAPER_HEIGHT - HEAD - EDGE) / size.height);
        const [width, height] = [size.width * scale, size.height * scale];
        const bottom = PAPER_HEIGHT - HEAD - height;
        paper.drawImage(await embedPicture(doc, await pagePicture(from, number, 1300, size)), { x: left, y: bottom, width, height });
        paper.drawRectangle({ x: left, y: bottom, width, height, borderColor: hexColor("#b0b0b0"), borderWidth: 0.5 });
        for (const kind of [side ? "added" : "removed", "looks"] as const) {
          for (const area of pair[kind]) {
            const color = hexColor(MARKS[kind]);
            paper.drawRectangle({
              x: left + area.x * width - 1, y: bottom + (1 - area.y - area.height) * height - 1, width: area.width * width + 2, height: area.height * height + 2,
              borderColor: color, borderWidth: 0.7, ...(kind === "looks" ? {} : { color, opacity: 0.22 }),
            });
          }
        }
      }
      progress((i + 1) / pairs.length);
    }
  }));
  return savePdf(doc);
}
