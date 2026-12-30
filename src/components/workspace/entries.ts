import type { ImageInfo } from "../../engines/image/types";
import type { PdfInfo, PdfNote } from "../../engines/pdf/types";
import type { ErrorCode } from "../../lib/errors";
import type { FileKind } from "../../lib/fileType";
import { baseName, outName } from "../../lib/names";
import { sum } from "../../lib/numbers";
import type { ImageOrigin, WorkFile } from "../../lib/workFiles";
import { T } from "../../text/en";

/** A file in the workspace, and what is known about it. */
export interface Entry {
  work: WorkFile;
  status: "checking" | "ready" | "error";
  image?: ImageInfo;
  pdf?: PdfInfo;
  error?: ErrorCode;
}
/** A PDF or a picture that has been read. */
export type PdfEntry = Entry & { pdf: PdfInfo };
export type ImageEntry = Entry & { image: ImageInfo };

/** A finished file. */
export interface OutFile {
  name: string;
  blob: Blob;
  kind: FileKind;
  /** Size of the file it was made from, to compare with. */
  before?: number;
  notes?: string[];
  origin?: ImageOrigin;
}

export const pdfOut = (entry: Entry, suffix: string, blob: Blob, notes: readonly PdfNote[] = [], compare = false): OutFile => ({
  name: outName(entry.work.name, suffix, "pdf"),
  blob,
  kind: "pdf",
  notes: notes.map((note) => T.notes[note]),
  ...(compare ? { before: entry.work.size } : {}),
});

export const totalSize = (entries: readonly Entry[]): number => sum(entries.map(({ work }) => work.size));

/** For the result of several files: the name of the only one, or a word for all of them. */
export const joinedName = (entries: readonly Entry[], many: string): string => (entries.length === 1 ? baseName(entries[0]!.work.name) : many);

/** What a result depends on in the files themselves. */
export const filesKey = (entries: readonly Entry[]) => entries.map(({ work }) => [work.id, work.page, work.svgWidth]);
