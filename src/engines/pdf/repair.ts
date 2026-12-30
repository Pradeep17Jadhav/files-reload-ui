import { PDFArray, PDFDict, PDFNumber, PDFParser, PDFRef, PDFWriter, type PDFContext, type PDFObject } from "@cantoo/pdf-lib";
import { bytesOf } from "../../lib/blobs";
import { AppError } from "../../lib/errors";
import { name } from "./document";
import { PdfiumDocument } from "./pdfium";
import { QpdfSession, runQpdf } from "./qpdf";
import type { PdfNote, PdfOutput } from "./types";

/** What a page may take over from the groups it is in. */
const HANDED_DOWN = ["Resources", "MediaBox", "CropBox", "Rotate"];

const isType = (object: PDFObject | undefined, type: string): object is PDFDict =>
  object instanceof PDFDict && object.get(name("Type")) === name(type);

/** Collects the pages by hand from whatever objects can still be read, and gives them a new list. */
function rebuild(context: PDFContext): { missing: boolean } {
  const objects = context.enumerateIndirectObjects();
  const found = objects.find(([, object]) => isType(object, "Catalog"));
  const catalog = found?.[1] instanceof PDFDict ? found[1] : context.obj({ Type: "Catalog" });
  const pages: PDFRef[] = [];
  const seen = new Set<PDFObject>();
  let missing = !found;
  const visit = (ref: PDFObject | undefined, handed: Map<string, PDFObject>) => {
    const node = ref && context.lookup(ref);
    if (!(node instanceof PDFDict) || !(ref instanceof PDFRef)) {
      missing = true;
      return;
    }
    if (seen.has(node)) return;
    seen.add(node);
    const kids = node.lookup(name("Kids"));
    const now = new Map(handed);
    for (const key of HANDED_DOWN) {
      const value = node.get(name(key));
      if (value) now.set(key, value);
    }
    if (kids instanceof PDFArray) for (const kid of kids.asArray()) visit(kid, now);
    else {
      for (const [key, value] of now) node.set(name(key), value);
      pages.push(ref);
    }
  };
  if (found) visit(catalog.get(name("Pages")), new Map());
  // Pages that nothing leads to any more.
  if (missing) for (const [ref, object] of objects) if (isType(object, "Page") && !seen.has(object)) pages.push(ref);
  if (!pages.length) throw new AppError("damaged");

  const list = context.obj({ Type: "Pages", Kids: pages, Count: pages.length });
  const listRef = context.register(list);
  for (const ref of pages) {
    const page = context.lookup(ref, PDFDict);
    page.set(name("Type"), name("Page"));
    page.set(name("Parent"), listRef);
    if (!(page.lookup(name("MediaBox")) instanceof PDFArray)) page.set(name("MediaBox"), context.obj([0, 0, 595, 842]));
    if (!(page.lookup(name("Rotate")) instanceof PDFNumber)) page.delete(name("Rotate"));
  }
  catalog.set(name("Pages"), listRef);
  context.trailerInfo.Root = found?.[0] ?? context.register(catalog);
  return { missing };
}

const countPages = async (file: Blob | Uint8Array): Promise<number> => {
  try {
    return await PdfiumDocument.use(file, ({ pageCount }) => pageCount);
  } catch (error) {
    if (error instanceof AppError && error.code === "protected") throw error;
    return 0;
  }
};

export async function repairPdf(file: Blob): Promise<PdfOutput> {
  const data = await bytesOf(file);
  const readable = await countPages(data);
  try {
    const session = await QpdfSession.open([data]);
    const blob = session.run("/i0.pdf");
    if (await countPages(blob) >= Math.max(1, readable)) return { blob, notes: [session.warned ? "repaired" : "not-broken"] };
  } catch (error) {
    if (error instanceof AppError && error.code === "wrong-password") throw new AppError("protected");
    // Too broken for the first way. The second one only wants objects that can be read.
  }
  let rebuilt: Uint8Array;
  let missing: boolean;
  try {
    const context = await PDFParser.forBytesWithOptions(data, Infinity, false).parseDocument();
    if (context.trailerInfo.Encrypt) throw new AppError("protected");
    ({ missing } = rebuild(context));
    rebuilt = await PDFWriter.forContext(context, Infinity).serializeToBuffer();
  } catch (error) {
    throw error instanceof AppError ? error : new AppError("damaged");
  }
  const blob = await runQpdf([rebuilt], "/i0.pdf");
  const pages = await countPages(blob);
  if (!pages) throw new AppError("damaged");
  const note: PdfNote = missing || !readable || pages < readable ? "repaired-partly" : "repaired";
  return { blob, notes: [note] };
}
