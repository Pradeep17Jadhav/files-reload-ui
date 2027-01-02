import type { ImageKind } from "../../lib/fileType";
import type { Anchor, Quad } from "../../lib/geometry";
import type { Frame } from "./frame";
import type { Hiding } from "./hide";
import type { Adjustments } from "./look";
import type { PaperLook } from "./paper";
import type { Line, Stroke } from "./stroke";
import type { TextBox } from "./textBoxes";

export type WriteFormat = "jpg" | "png" | "webp" | "avif" | "gif" | "bmp" | "tiff" | "ico" | "jxl";
export const WRITE_FORMATS: readonly WriteFormat[] = ["jpg", "png", "webp", "avif", "gif", "bmp", "tiff", "ico", "jxl"];
/** GIF is left out: a pixel is either there or not, which makes edges jagged. */
export const ALPHA_FORMATS: readonly WriteFormat[] = ["png", "webp", "avif", "tiff", "ico", "jxl"];
export const LOSSY_FORMATS: readonly WriteFormat[] = ["jpg", "webp", "avif", "jxl"];

export type Op =
  | { type: "resize"; unit: "px" | "percent"; width: number | null; height: number | null; fit: "exact" | "inside"; enlarge: boolean }
  | { type: "crop"; x: number; y: number; width: number; height: number; circle: boolean }
  | { type: "rotate"; quarters: number; angle: number; flipX: boolean; flipY: boolean }
  | { type: "round"; unit: "px" | "percent"; radii: [number, number, number, number] }
  | {
      type: "watermark";
      text: string;
      image: Blob | null;
      color: string;
      /** Width of the mark, as a percentage of the picture's width. */
      size: number;
      opacity: number;
      angle: number;
      tiled: boolean;
      anchor: Anchor;
    }
  | ({ type: "blur" } & Hiding)
  /** Takes a sheet that was photographed at an angle, and lays it flat. */
  | { type: "straighten"; corners: Quad }
  | { type: "paper"; look: PaperLook }
  /** Takes the background away. Without a mask only the lines by hand count. */
  | { type: "cutout"; mask: Blob | null; strokes: Stroke[] }
  | ({ type: "adjust" } & Adjustments)
  /** Fills what a line covers with what lies around it. */
  | { type: "erase"; line: Line }
  | ({ type: "frame" } & Frame)
  | { type: "texts"; texts: TextBox[] }
  /** Into the middle of a square, with empty room around it, as a part of the side. */
  | { type: "square"; size: number; margin: number; color: string | null }
  | { type: "flatten"; color: string };

export interface ImageSource {
  /** A bitmap is only sent for what a worker cannot read itself, such as an SVG. */
  data: Blob | ImageBitmap;
  kind: ImageKind;
  page?: number | undefined;
}

export interface ImageOutput {
  format: WriteFormat;
  /** 1 to 100, for the formats that lose quality. */
  quality: number;
  background: string | null;
  removeMetadata: boolean;
  icoSizes?: number[] | undefined;
  targetBytes?: number | undefined;
  allowSmaller?: boolean | undefined;
  /** Written fast instead of small, for a picture that other tools go on with. */
  fast?: boolean | undefined;
}

/** A picture, and the edits that earlier steps made. They are always done on the original pixels. */
export interface EditedSource {
  source: ImageSource;
  before: Op[];
}

export interface ImageJob extends EditedSource {
  ops: Op[];
  output: ImageOutput;
  /** Writes the picture again even if nothing was edited, and keeps the original if that is smaller. */
  recompress?: boolean | undefined;
}

/** A small picture of the edits, while options change. */
export interface PreviewJob extends EditedSource {
  ops: Op[];
  /** Longest side of the copy that is worked on. */
  side: number;
  /** Stands for `source`, `before` and `side`, so that the copy can be used again. */
  key: string;
}

export type ImageNote =
  | "first-frame"
  | "srgb"
  | "kept-original"
  | "untouched"
  | "metadata-lost"
  | "target-missed"
  | "target-scaled"
  | "png-lossless"
  | "png-colors";

export interface ImageResult {
  blob: Blob;
  width: number;
  height: number;
  notes: ImageNote[];
}

export interface ImageInfo {
  width: number;
  height: number;
  pages: number;
  /** More than one for a GIF that moves. */
  frames: number;
  alpha: boolean;
  metadata: boolean;
  notes: ImageNote[];
  /** A picture that every browser can show, the right way up. */
  preview: Blob;
}
