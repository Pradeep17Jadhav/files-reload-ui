import type { Op } from "../../engines/image/types";
import { errorCode, type ErrorCode } from "../../lib/errors";
import { detect, type FileKind, type ImageKind } from "../../lib/fileType";

/** Where a picture came from. Edits made one after the other are all done on these pixels, and written once. */
export interface ImageOrigin {
  file: Blob;
  kind: ImageKind;
  page: number;
  svgWidth: number | null;
  ops: Op[];
  /** An earlier tool removed the photo details, so they must not come back from the original. */
  stripped: boolean;
}

export interface WorkFile {
  id: string;
  name: string;
  file: Blob;
  size: number;
  kind: FileKind;
  error?: ErrorCode;
  /** For a picture that was edited by another tool just before. */
  origin?: ImageOrigin;
  /** Which picture of a TIFF, from 0. */
  page: number;
  svgWidth: number | null;
}

let next = 1;
export const newId = (): string => `f${next++}`;

export function makeWorkFiles(files: readonly File[]): Promise<WorkFile[]> {
  return Promise.all(
    files.map(async (file): Promise<WorkFile> => {
      const base = { id: newId(), name: file.name, file, size: file.size, page: 0, svgWidth: null };
      try {
        return { ...base, kind: await detect(file) };
      } catch (error) {
        return { ...base, kind: "pdf", error: errorCode(error) };
      }
    }),
  );
}
