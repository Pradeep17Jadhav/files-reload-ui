import { PDFDict, PDFHexString, PDFString } from "@cantoo/pdf-lib";
import { loadPdf, name, savePdf } from "./document";
import { tidy } from "./pages";
import type { PdfDates, PdfDetails } from "./types";

const KEYS: Record<keyof PdfDetails, string> = {
  title: "Title", author: "Author", subject: "Subject", keywords: "Keywords", creator: "Creator", producer: "Producer",
};

export async function readDetails(file: Blob): Promise<{ details: PdfDetails; dates: PdfDates }> {
  const { context } = await loadPdf(file);
  const info = context.trailerInfo.Info && context.lookup(context.trailerInfo.Info);
  const value = (key: string) => {
    const text = info instanceof PDFDict ? info.lookup(name(key)) : undefined;
    return text instanceof PDFString || text instanceof PDFHexString ? text : null;
  };
  const date = (key: string) => {
    try {
      return value(key)?.decodeDate().getTime() ?? null;
    } catch {
      return null; // Not written the way it should be.
    }
  };
  const entries = Object.entries(KEYS).map(([key, inFile]) => [key, value(inFile)?.decodeText() ?? ""]);
  return { details: Object.fromEntries(entries) as PdfDetails, dates: { created: date("CreationDate"), changed: date("ModDate") } };
}

/** `null` removes everything, also what programs leave behind on single pages. */
export async function writeDetails(file: Blob, details: PdfDetails | null): Promise<Blob> {
  const doc = await loadPdf(file);
  const { context } = doc;
  // A second copy of the same details in another format, which would now say something else.
  doc.catalog.delete(name("Metadata"));
  if (!details) {
    delete context.trailerInfo.Info;
    doc.catalog.delete(name("PieceInfo"));
    for (const { node } of doc.getPages()) for (const key of ["Metadata", "PieceInfo", "LastModified"]) node.delete(name(key));
  } else {
    const before = context.trailerInfo.Info && context.lookup(context.trailerInfo.Info);
    const info = before instanceof PDFDict ? before : context.obj({});
    if (info !== before) context.trailerInfo.Info = context.register(info);
    for (const [key, inFile] of Object.entries(KEYS) as [keyof PdfDetails, string][]) {
      const text = details[key].trim();
      if (text) info.set(name(inFile), PDFHexString.fromText(text));
      else info.delete(name(inFile));
    }
  }
  return tidy(await savePdf(doc));
}
