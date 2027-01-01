import type { ImageInfo } from "../../engines/image/types";
import type { PdfInfo, PdfNote } from "../../engines/pdf/types";
import type { VideoInfo } from "../../engines/video/types";
import type { ErrorCode } from "../../lib/errors";
import type { FileKind } from "../../lib/fileType";
import { baseName, outName } from "../../lib/names";
import { sum } from "../../lib/numbers";
import { workKey, type ImageOrigin, type WorkFile } from "../../lib/workFiles";
import { T } from "../../text/en";
import type { SoundInfo } from "../../workers/sound";

/** A file in the workspace, and what is known about it. */
export interface Entry {
  work: WorkFile;
  /** The file with another page or width, while that is being read. Until then, everything here is about `work`. */
  next?: WorkFile | undefined;
  status: "checking" | "ready" | "error";
  image?: ImageInfo;
  pdf?: PdfInfo;
  sound?: SoundInfo;
  video?: VideoInfo;
  error?: ErrorCode | undefined;
}
/** A file that has been read. */
export type PdfEntry = Entry & { pdf: PdfInfo };
export type ImageEntry = Entry & { image: ImageInfo };
export type SoundEntry = Entry & { sound: SoundInfo };
export type VideoEntry = Entry & { video: VideoInfo };

/** A finished file. */
export interface OutFile {
  name: string;
  blob: Blob;
  kind: FileKind;
  /** Size of the file it was made from, to compare with. */
  before?: number;
  notes?: string[];
  origin?: ImageOrigin;
  /** Makes the same as a PNG or a WAV, for the next tool to go on without loss. For a picture that has no single original, and for sound. */
  lossless?(): Promise<Blob>;
}

/** A PDF as a result. `before` is the size of what it was made from, where that says something. */
export const pdfNamed = (name: string, blob: Blob, notes: readonly PdfNote[] = [], before?: number): OutFile =>
  ({ name: `${name}.pdf`, blob, kind: "pdf", notes: notes.map((note) => T.notes[note]), ...(before === undefined ? {} : { before }) });

/** A PDF that was made out of one file, and is named after it. */
export const pdfOut = (entry: Entry, suffix: string, blob: Blob, notes: readonly PdfNote[] = [], compare = false): OutFile =>
  ({ ...pdfNamed("", blob, notes, compare ? entry.work.size : undefined), name: outName(entry.work.name, suffix, "pdf") });

/** Says something about all of these files once, beside the first of them. */
export const noteOnFirst = (files: readonly OutFile[], notes: string[]): OutFile[] => files.map((file, i) => (i ? file : { ...file, notes }));

export const totalSize = (entries: readonly Entry[]): number => sum(entries.map(({ work }) => work.size));

/** For the result of several files: the name of the only one, or a word for all of them. */
export const joinedName = (entries: readonly Entry[], many: string): string => (entries.length === 1 ? baseName(entries[0]!.work.name) : many);

/** What a result depends on in the files themselves. */
export const filesKey = (entries: readonly Entry[]) => entries.map(({ work }) => workKey(work));
