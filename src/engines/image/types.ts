import type { ImageKind } from "../../lib/fileType";
import type { Anchor, Area, Quad } from "../../lib/geometry";
import type { Adjustments } from "./adjust";
import type { PaperLook } from "./paper";
import type { Stroke } from "./stroke";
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
  | {
      type: "blur";
      areas: Area[];
      /** Blurred, in large squares, or covered with a color. */
      look: "blur" | "pixels" | "color";
      /** 1 to 100. */
      strength: number;
      color: string;
      round: boolean;
    }
  /** Takes a sheet that was photographed at an angle, and lays it flat. */
  | { type: "straighten"; corners: Quad }
  | { type: "paper"; look: PaperLook }
  /** Takes the background away. Without a mask only the lines by hand count. */
  | { type: "cutout"; mask: Blob | null; strokes: Stroke[] }
  | ({ type: "adjust" } & Adjustments)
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
}

export interface ImageJob {
  source: ImageSource;
  ops: Op[];
  output: ImageOutput;
  /** Writes the picture again even if nothing was edited, and keeps the original if that is smaller. */
  recompress?: boolean | undefined;
  /** Works on a small copy, for a preview while options change. */
  previewSize?: number | undefined;
}

export type ImageNote =
  | "first-frame"
  | "srgb"
  | "kept-original"
  | "untouched"
  | "metadata-lost"
  | "target-missed"
  | "target-scaled"
  | "png-lossless";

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
