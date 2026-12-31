import type { PageLayout, PageSize } from "../engines/pdf/types";
import { clamp } from "./numbers";

export const PAPER = { a4: { width: 595.28, height: 841.89 }, letter: { width: 612, height: 792 } } as const;
/** All paper that people print on, standing upright. */
export const PAPERS = {
  ...PAPER, a3: { width: 841.89, height: 1190.55 }, a5: { width: 419.53, height: 595.28 }, legal: { width: 612, height: 1008 }, tabloid: { width: 792, height: 1224 },
} as const;
export type Paper = keyof typeof PAPERS;
/** How large a picture's pixel is on a page of its own size: 96 to the inch, as on a screen. */
const POINTS_PER_PIXEL = 72 / 96;
/** Shortest and longest side that readers accept. */
export const MIN_PAGE = 3;
export const MAX_PAGE = 14_400;

/** How large a page is on a screen when it is shown in its real size. */
export const pageOnScreen = ({ width, height }: PageSize): PageSize => ({ width: width / POINTS_PER_PIXEL, height: height / POINTS_PER_PIXEL });

/** The page that a picture of some pixels gets. */
export function picturePage(width: number, height: number, layout: PageLayout): PageSize {
  const paper = layout.custom ?? (layout.paper === "image" ? null : PAPER[layout.paper]);
  if (!paper) {
    const scale = Math.min(POINTS_PER_PIXEL, (MAX_PAGE - 2 * layout.margin) / Math.max(width, height));
    return { width: width * scale + 2 * layout.margin, height: height * scale + 2 * layout.margin };
  }
  const short = Math.min(paper.width, paper.height);
  const long = Math.max(paper.width, paper.height);
  const landscape = layout.orientation === "landscape" || (layout.orientation === "auto" && width > height);
  return landscape ? { width: long, height: short } : { width: short, height: long };
}

/** A picture that fills its page as far as it can, with nothing cut off. */
export const PLAIN_LAYOUT: PageLayout = { paper: "a4", orientation: "auto", margin: 0, fit: "contain" };

export type PageUnit = "mm" | "in" | "pt";
const POINTS: Record<PageUnit, number> = { mm: 72 / 25.4, in: 72, pt: 1 };
export const UNIT_DIGITS: Record<PageUnit, number> = { mm: 0, in: 2, pt: 0 };

export const toUnit = (points: number, unit: PageUnit): number => {
  const step = 10 ** UNIT_DIGITS[unit];
  return Math.round((points / POINTS[unit]) * step) / step;
};
export const toPoints = (value: number, unit: PageUnit): number => clamp(value * POINTS[unit], MIN_PAGE, MAX_PAGE);
