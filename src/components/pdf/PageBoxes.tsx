import type { PageArea, PageSize } from "../../engines/pdf/types";
import { pageOnScreen } from "../../lib/pageSize";
import type { PdfPictures } from "../../workers/clients";
import { BoxEditor, type Box, type BoxEditorProps } from "../BoxEditor";
import type { PdfEntry } from "../workspace/entries";
import { PdfViewer } from "./PdfViewer";
import { usePagePicture } from "./usePagePicture";

export type PageBox = Box & PageArea;

interface Props extends Pick<BoxEditorProps, "look" | "draw" | "ratio" | "onTap" | "children" | "selected" | "onSelect"> {
  entry: PdfEntry;
  page: number;
  onPage(page: number): void;
  boxes: readonly PageBox[];
  onBoxes(boxes: PageBox[]): void;
}

/** The pages of a file, with boxes on them. `usePageBoxes` keeps them. */
export function PageBoxes({ entry, page, onPage, boxes, onBoxes, ...editor }: Props) {
  const { sizes } = entry.pdf;
  return (
    <PdfViewer file={entry.work.file} sizes={sizes} page={page} onPage={(next) => { editor.onSelect(null); onPage(next); }}
      work={(pictures, shown) => (
        <OnePage key={shown} pictures={pictures} page={shown} size={sizes[shown]!} {...editor}
          boxes={boxes.filter((box) => box.page === shown)}
          onChange={(changed) => onBoxes([...boxes.filter((box) => box.page !== shown), ...changed.map((box) => ({ ...box, page: shown }))])} />
      )} />
  );
}

interface OnePageProps extends Omit<BoxEditorProps, "src" | "size"> {
  pictures: PdfPictures | null;
  page: number;
  size: PageSize;
}

function OnePage({ pictures, page, size, ...editor }: OnePageProps) {
  return <BoxEditor src={usePagePicture(pictures, page, size)} size={pageOnScreen(size)} {...editor} />;
}
