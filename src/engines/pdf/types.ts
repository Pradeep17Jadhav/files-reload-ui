import type { Anchor, Area, Size } from "../../lib/geometry";
import type { ImageSource } from "../image/types";

/** In points, 72 to the inch, the way the page is shown. */
export type PageSize = Size;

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
  /** Clear areas become white, so that the picture can be stored small. */
  solid?: boolean | undefined;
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

export type CompressLevel = "light" | "balanced" | "strong";
export type PdfNote =
  | "kept-original" | "target-missed" | "no-images" | "dpi-lowered"
  | "repaired" | "repaired-partly" | "not-broken" | "answers-fixed" | "pictures-skipped";

/** A place on a page, by its number from 0. */
export interface PageArea extends Area {
  page: number;
}

/** A word on a page, and the line it is in, counted from 0. */
export interface PageWord extends Area {
  text: string;
  line: number;
}

/** What a PDF says about itself. */
export interface PdfDetails {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
}
export type PdfDates = { created: number | null; changed: number | null };

export interface FormField {
  name: string;
  /** What the person who made the form called it, for people. */
  label: string;
  type: "text" | "check" | "choice" | "radio" | "list";
  value: string | string[] | boolean;
  options: string[];
  multiline: boolean;
  password: boolean;
  maxLength: number | null;
  required: boolean;
  readOnly: boolean;
  places: (PageArea & { option?: string | undefined })[];
}
/** A field to put on a page. */
export interface NewField extends PageArea {
  type: "text" | "long" | "check" | "choice";
  /** What it asks for. Screen readers say it, and the filled in data goes by it. */
  name: string;
  /** For a list to choose from. */
  options: string[];
  required: boolean;
}
export type FormAnswers = Record<string, FormField["value"]>;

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

/** Files that every tool but one turns away. */
export type Takes = "protected" | "damaged";
