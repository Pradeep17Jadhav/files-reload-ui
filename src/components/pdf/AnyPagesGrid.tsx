import type { PdfInfo } from "../../engines/pdf/types";
import { formatPages } from "../../lib/pageRanges";
import { ALL_PAGES, pagesOf, type AnyPagesValue } from "./AnyPages";
import { SelectGrid } from "./PageGrid";

function shown(value: AnyPagesValue, count: number): Set<number> {
  try {
    return new Set(pagesOf(value, count) ?? Array.from({ length: count }, (_, i) => i));
  } catch {
    return new Set();
  }
}

/** The pages to click, in step with "All pages" or the numbers typed beside them. */
export function AnyPagesGrid({ file, pdf, value, onChange, turn = 0 }: { file: Blob; pdf: PdfInfo; value: AnyPagesValue; onChange(value: AnyPagesValue): void; turn?: number }) {
  return (
    <SelectGrid file={file} sizes={pdf.sizes} turn={turn} selected={shown(value, pdf.pages)}
      onSelect={(chosen) => onChange(chosen.size === pdf.pages ? ALL_PAGES : { mode: "some", text: formatPages(chosen) })} />
  );
}
