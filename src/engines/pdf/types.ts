import type { Anchor, ImageSource } from "../image/types";
import type { PageSize } from "./pdfium";
export type { PageSize };

export interface PdfInfo {
  pages: number;
  sizes: PageSize[];
  signed: boolean;
  preview: Blob;
}

/** A page of the result: one of the original, counted from 0, or an empty one. */
export interface PlannedPage {
  page: number | null;
  /** Extra clockwise turn: 0, 90, 180 or 270. */
  turn: number;
  size?: PageSize | undefined;
}

/** A page of the result, from 0, with a new size in points, as it is seen. */
export interface PageResize extends PageSize {
  page: number;
}

export type PaperSize = "image" | "a4" | "letter";
export interface PageLayout {
  paper: PaperSize;
  orientation: "auto" | "portrait" | "landscape";
  /** In points. */
  margin: number;
  fit: "contain" | "cover";
  /** Paper of another size, in the place of `paper`. */
  custom?: PageSize | undefined;
}

export type MergePart = { type: "pdf"; data: Blob } | { type: "image"; source: ImageSource; layout: PageLayout };

export type NumberStyle = "n" | "page-n" | "n-of-total" | "page-n-of-total";
export interface PageNumberOptions {
  /** Pages that get a number, from 0. */
  pages: number[];
  anchor: Anchor;
  style: NumberStyle;
  start: number;
  size: number;
  margin: number;
  color: string;
}

export interface PdfWatermarkOptions {
  pages: number[] | null;
  text: string;
  image: Blob | null;
  color: string;
  size: number;
  opacity: number;
  angle: number;
  tiled: boolean;
  anchor: Anchor;
}

/** Parts of the page as it is shown, from 0 to 1, from the top left. */
export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type CompressLevel = "light" | "balanced" | "strong";
export type PdfNote = "kept-original" | "target-missed" | "no-images" | "dpi-lowered";

export interface PdfOutput {
  blob: Blob;
  notes: PdfNote[];
}

export interface PageImageOptions {
  pages: number[] | null;
  format: "jpg" | "png" | "webp";
  dpi: number;
  quality: number;
}
