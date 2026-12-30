import type { ImageKind } from "../../lib/fileType";

export type WriteFormat = "jpg" | "png" | "webp" | "avif" | "gif" | "bmp" | "tiff" | "ico";
export const WRITE_FORMATS: readonly WriteFormat[] = ["jpg", "png", "webp", "avif", "gif", "bmp", "tiff", "ico"];
/** GIF is left out: a pixel is either there or not, which makes edges jagged. */
export const ALPHA_FORMATS: readonly WriteFormat[] = ["png", "webp", "avif", "tiff", "ico"];
export const LOSSY_FORMATS: readonly WriteFormat[] = ["jpg", "webp", "avif"];

export type Anchor = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br";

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
  alpha: boolean;
  metadata: boolean;
  notes: ImageNote[];
  /** A picture that every browser can show, the right way up. */
  preview: Blob;
}
