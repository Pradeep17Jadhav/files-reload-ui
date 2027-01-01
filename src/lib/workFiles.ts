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
  /** The same sound without loss, when another tool made this file just before. */
  best?: Blob;
  /** For a picture that was edited by another tool just before. */
  origin?: ImageOrigin;
  /** Which picture of a TIFF, from 0. */
  page: number;
  svgWidth: number | null;
  /** The file as it came, when it was turned, cropped or resized here since. */
  came?: WorkFile;
  /** The number of its last quick edit. What was drawn on the picture before that is out of place now. */
  edit?: number;
  /** `file` still has to be written, from `origin`. */
  unwritten?: boolean;
}

let next = 1;
let nextEdit = 1;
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
/** Where the picture came from, so that more edits are done on those pixels. */
export const originOf = (work: WorkFile): ImageOrigin => work.origin ?? plainOrigin(work);

/** Formats whose pictures would lose quality as a JPG. */
const LOSSLESS: readonly InputKind[] = ["png", "gif", "bmp", "ico", "tiff", "svg", "psd"];

/** The file after a quick edit. The edits are added to those of the original, so that nothing is lost by writing it in between. */
export function editedWork(work: WorkFile, ops: Op[], alpha: boolean): WorkFile {
  const origin = originOf(work);
  return {
    ...work, came: work.came ?? work, edit: nextEdit++, unwritten: true, svgWidth: null,
    kind: alpha || LOSSLESS.includes(origin.kind) ? "png" : "jpg",
    origin: { ...origin, ops: [...origin.ops, ...ops] },
  };
}

/** The file as the person knows it. Its size and its format are what results are compared with. */
export const cameAs = (work: WorkFile): WorkFile => work.came ?? work;

/** The picture or the PDF that is worked on. A TIFF has several, and a quick edit makes another picture out of it. */
export const pictureKey = ({ id, page, edit }: WorkFile): string => `${id}/${page}${edit ? `e${edit}` : ""}`;
/** The same, and how large a drawing is drawn. Changes with everything in the file that a result depends on. */
export const workKey = (work: WorkFile): string => `${pictureKey(work)}/${work.svgWidth}`;
