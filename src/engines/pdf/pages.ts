import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { QpdfSession } from "./qpdf";
import type { MergePart, PageResize, PlannedPage } from "./types";

/**
 * Everything that only moves whole pages around. qpdf copies pages as they are, so text and pictures cannot get worse,
 * and it leaves out what no page uses any more, so a removed page is really gone from the file.
 */

const bytes = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());
export const pdfBlob = (data: Uint8Array<ArrayBuffer>): Blob => new Blob([data], { type: MIME.pdf });
const TIDY = ["--remove-unreferenced-resources=yes"];
const range = (pages: readonly number[]) => pages.map((page) => page + 1).join(",");

/** Most jobs change no size, and then the code that can is not even loaded. */
async function resized(file: Blob, resize: PageResize[]): Promise<Blob> {
  return resize.length ? (await import("./draw")).resizePages(file, resize) : file;
}

export async function mergeFiles(parts: MergePart[], resize: PageResize[], progress: (value: number) => void): Promise<Blob> {
  const inputs: Uint8Array[] = [];
  for (const [i, part] of parts.entries()) {
    if (part.type === "pdf") inputs.push(await bytes(part.data));
    else {
      const { imagesToPdf } = await import("./images");
      inputs.push(await bytes(await imagesToPdf([part.source], part.layout)));
    }
    progress((0.6 * (i + 1)) / parts.length);
  }
  const session = await QpdfSession.open(inputs);
  const [out] = session.run(["--empty", "--pages", ...inputs.flatMap((_, i) => [`/i${i}.pdf`, "1-z"]), "--", "/o.pdf"]);
  return resized(pdfBlob(out!), resize);
}

/** One file for each group of pages. */
export async function splitFile(file: Blob, groups: number[][], progress: (value: number) => void): Promise<Blob[]> {
  if (groups.length === 0 || groups.some((group) => group.length === 0)) throw new AppError("no-pages");
  const session = await QpdfSession.open([await bytes(file)]);
  return groups.map((group, i) => {
    const [out] = session.run([...TIDY, "/i0.pdf", "--pages", ".", range(group), "--", "/o.pdf"]);
    progress((i + 1) / groups.length);
    return pdfBlob(out!);
  });
}

export async function arrangePages(file: Blob, plan: PlannedPage[], resize: PageResize[]): Promise<Blob> {
  if (plan.length === 0) throw new AppError("no-pages");
  const inputs = [await bytes(file)];
  const blanks = plan.filter((entry) => entry.page === null);
  if (blanks.length) {
    const { PDFDocument } = await import("@cantoo/pdf-lib");
    const doc = await PDFDocument.create();
    for (const { size } of blanks) doc.addPage([size?.width ?? 595, size?.height ?? 842]);
    inputs.push(new Uint8Array(await doc.save()));
  }
  const args: string[] = [];
  let blank = 0;
  let last = "";
  for (const { page } of plan) {
    const from = page === null ? "/i1.pdf" : ".";
    const number = String(page === null ? ++blank : page + 1);
    if (from === last) args[args.length - 1] += `,${number}`;
    else args.push(from, number);
    last = from;
  }
  const turns = [90, 180, 270].flatMap((turn) => {
    const pages = plan.flatMap((entry, i) => (entry.turn === turn ? [i] : []));
    return pages.length ? [`--rotate=+${turn}:${range(pages)}`] : [];
  });
  const session = await QpdfSession.open(inputs);
  const [out] = session.run([...TIDY, "/i0.pdf", "--pages", ...args, "--", ...turns, "/o.pdf"]);
  return resized(pdfBlob(out!), resize);
}

export async function rotatePages(file: Blob, turn: number, pages: number[] | null): Promise<Blob> {
  const session = await QpdfSession.open([await bytes(file)]);
  const [out] = session.run([`--rotate=+${turn}:${pages ? range(pages) : "1-z"}`, "/i0.pdf", "/o.pdf"]);
  return pdfBlob(out!);
}

export async function protectFile(file: Blob, password: string): Promise<Blob> {
  const session = await QpdfSession.open([await bytes(file)]);
  const [out] = session.run(["--encrypt", `--user-password=${password}`, `--owner-password=${password}`, "--bits=256", "--", "/i0.pdf", "/o.pdf"]);
  return pdfBlob(out!);
}

/** Only ever tries the password it is given. */
export async function unlockFile(file: Blob, password: string): Promise<Blob> {
  if (!password) throw new AppError("wrong-password");
  const session = await QpdfSession.open([await bytes(file)]);
  const [out] = session.run([`--password=${password}`, "--decrypt", "/i0.pdf", "/o.pdf"]);
  return pdfBlob(out!);
}
