import { countTo } from "../../lib/lists";
import { newBoxId } from "../BoxEditor";
import { useFileState } from "../hooks";
import { useBoxes } from "../useBoxes";
import type { PdfEntry } from "../workspace/entries";
import type { PageBox } from "./PageBoxes";

/** Boxes on the pages of each file, and which page is shown. */
export function usePageBoxes<B extends PageBox = PageBox>() {
  const boxes = useBoxes<B>();
  const page = useFileState<number>(() => 0);
  return {
    ...boxes,
    pageOf: page.of,
    showPage: page.set,
    /** For `PageBoxes`. */
    onPages: (entry: PdfEntry) => ({ ...boxes.editing(entry), entry, page: page.of(entry), onPage: (next: number) => page.set(entry, next) }),
  };
}

/** The same box for each of the other pages. */
export const onOtherPages = <B extends PageBox>(box: B, pages: number): B[] =>
  countTo(pages).filter((page) => page !== box.page).map((page) => ({ ...box, id: newBoxId(), page }));
