import { AppError } from "../../lib/errors";
import { QpdfSession, runQpdf } from "./qpdf";
import type { MergePart, PageResize, PlannedPage } from "./types";

/**
 * Everything that only moves whole pages around. qpdf copies pages as they are, so text and pictures cannot get worse,
 * and it leaves out what no page uses any more, so a removed page is really gone from the file.
 */

const TIDY = "--remove-unreferenced-resources=yes";
const EVERY = "1-z";
const range = (pages: readonly number[]) => pages.map((page) => page + 1).join(",");

/** Files and their pages, the way qpdf wants them. Pages that follow each other in one file become one entry. */
function pageList(pages: Iterable<[file: string, page: number]>): string[] {
  const args: string[] = [];
  let last = "";
  for (const [file, page] of pages) {
    if (file === last) args[args.length - 1] += `,${page + 1}`;
    else args.push(file, String(page + 1));
    last = file;
  }
  return args;
}

/** Most jobs change no size, and then the code that can is not even loaded. */
async function resized(file: Blob, resize: PageResize[]): Promise<Blob> {
  return resize.length ? (await import("./draw")).resizePages(file, resize) : file;
}

/** Writes the file again with only what its pages use, so that removed things are really gone. */
export const tidy = (file: Blob): Promise<Blob> => runQpdf([file], TIDY, "/i0.pdf", "--pages", ".", EVERY, "--");

/** `order` names every page of the result by its file and its number there. Without it, the files follow each other. */
export async function mergeFiles(
  parts: MergePart[], order: [part: number, page: number][] | null, resize: PageResize[], progress: (value: number) => void,
): Promise<Blob> {
  const inputs: Blob[] = [];
  for (const [i, part] of parts.entries()) {
    inputs.push(part.type === "pdf" ? part.data : await (await import("./images")).imagesToPdf([part.source], part.layout));
    progress((0.6 * (i + 1)) / parts.length);
  }
  const pages = order
    ? pageList(order.map(([part, page]) => [`/i${part}.pdf`, page]))
    : inputs.flatMap((_, i) => [`/i${i}.pdf`, EVERY]);
  return resized(await runQpdf(inputs, "--empty", "--pages", ...pages, "--"), resize);
}

/** One file for each group of pages. */
export async function splitFile(file: Blob, groups: number[][], progress: (value: number) => void): Promise<Blob[]> {
  if (groups.length === 0 || groups.some((group) => group.length === 0)) throw new AppError("no-pages");
  const session = await QpdfSession.open([file]);
  return groups.map((group, i) => {
    const out = session.run(TIDY, "/i0.pdf", "--pages", ".", range(group), "--");
    progress((i + 1) / groups.length);
    return out;
  });
}

/** A file of empty pages, to take some from. */
async function blankPages(pages: PlannedPage[]): Promise<Uint8Array> {
  const { PDFDocument } = await import("@cantoo/pdf-lib");
  const doc = await PDFDocument.create();
  for (const { size } of pages) doc.addPage([size?.width ?? 595, size?.height ?? 842]);
  return doc.save();
}

export async function arrangePages(file: Blob, plan: PlannedPage[], resize: PageResize[]): Promise<Blob> {
  if (plan.length === 0) throw new AppError("no-pages");
  const blanks = plan.filter(({ page }) => page === null);
  let blank = 0;
  const pages = pageList(plan.map(({ page }) => (page === null ? ["/i1.pdf", blank++] : [".", page])));
  const turns = [90, 180, 270].flatMap((turn) => {
    const turned = plan.flatMap((entry, i) => (entry.turn === turn ? [i] : []));
    return turned.length ? [`--rotate=+${turn}:${range(turned)}`] : [];
  });
  const inputs = blanks.length ? [file, await blankPages(blanks)] : [file];
  return resized(await runQpdf(inputs, TIDY, "/i0.pdf", "--pages", ...pages, "--", ...turns), resize);
}

export const rotatePages = (file: Blob, turn: number, pages: number[] | null): Promise<Blob> =>
  runQpdf([file], `--rotate=+${turn}:${pages ? range(pages) : EVERY}`, "/i0.pdf");

export const protectFile = (file: Blob, password: string): Promise<Blob> =>
  runQpdf([file], "--encrypt", `--user-password=${password}`, `--owner-password=${password}`, "--bits=256", "--", "/i0.pdf");

/** Only ever tries the password it is given. */
export async function unlockFile(file: Blob, password: string): Promise<Blob> {
  if (!password) throw new AppError("wrong-password");
  return runQpdf([file], `--password=${password}`, "--decrypt", "/i0.pdf");
}
