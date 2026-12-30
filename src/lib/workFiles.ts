import type { Op } from "../engines/image/types";
import { errorCode, type ErrorCode } from "./errors";
import { detect, type ImageKind, type InputKind } from "./fileType";

/** Where a picture came from. Edits made one after the other are all done on these pixels, and written once. */
export interface ImageOrigin {
  file: Blob;
  kind: ImageKind;
  /** Which picture of a TIFF, from 0. */
  page: number;
  svgWidth: number | null;
  ops: Op[];
  /** An earlier tool removed the photo details, so they must not come back from the original. */
  stripped: boolean;
}

/** A file that a person chose, or that another tool made. */
export interface WorkFile {
  id: string;
  name: string;
  file: Blob;
  size: number;
  kind: InputKind;
  error?: ErrorCode;
  /** For a picture that was edited by another tool just before. */
  origin?: ImageOrigin;
  /** Which picture of a TIFF, from 0. */
  page: number;
  svgWidth: number | null;
}

let next = 1;
export const makeWorkFile = (name: string, file: Blob, kind: InputKind): WorkFile =>
  ({ id: `f${next++}`, name, file, size: file.size, kind, page: 0, svgWidth: null });

export const makeWorkFiles = (files: readonly File[]): Promise<WorkFile[]> =>
  Promise.all(files.map(async (file) => {
    try {
      return makeWorkFile(file.name, file, await detect(file));
    } catch (error) {
      return { ...makeWorkFile(file.name, file, "pdf"), error: errorCode(error) };
    }
  }));

/** The file as it is, without the edits that led to it. */
export const plainOrigin = (work: WorkFile): ImageOrigin => ({
  file: work.file, kind: work.kind as ImageKind, page: work.page, svgWidth: work.svgWidth, ops: [], stripped: false,
});
