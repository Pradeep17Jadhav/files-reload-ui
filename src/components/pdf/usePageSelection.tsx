import type { ReactNode } from "react";
import { countTo } from "../../lib/lists";
import { useFileState } from "../hooks";
import type { PdfEntry } from "../workspace/entries";
import { PageRangeField, SelectButtons } from "./PageChoice";
import { SelectGrid } from "./PageGrid";

/** For tools that keep or remove the pages a person clicks. The pages can be dragged into another order too. */
export function usePageSelection({ removing = false }: { removing?: boolean } = {}) {
  const chosen = useFileState<ReadonlySet<number>>(() => new Set());
  const order = useFileState<number[]>((entry) => countTo(entry.pdf!.pages));
  return {
    /** Changes with everything that a person did here. */
    settings: [chosen.all, order.all],
    chosen: (entry: PdfEntry): ReadonlySet<number> => chosen.of(entry),
    /** Every page of the file, in the order that it is shown in. */
    order: (entry: PdfEntry): number[] => order.of(entry),
    grid: (entry: PdfEntry): ReactNode => (
      <SelectGrid file={entry.work.file} sizes={entry.pdf.sizes} removing={removing} selected={chosen.of(entry)} onSelect={(pages) => chosen.set(entry, pages)}
        order={order.of(entry)} onOrder={(pages) => order.set(entry, pages)}
        toolbar={<SelectButtons count={entry.pdf.pages} onSelect={(pages) => chosen.set(entry, pages)} />} />
    ),
    field: (entry: PdfEntry): ReactNode => (
      <PageRangeField key={entry.work.id} count={entry.pdf.pages} selected={chosen.of(entry)} onSelect={(pages) => chosen.set(entry, pages)} />
    ),
  };
}
