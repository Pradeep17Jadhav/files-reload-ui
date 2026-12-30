import { useState } from "react";
import { Callout } from "uireload/components/callout";
import { NumberField } from "uireload/components/number-field";
import { Pagination } from "uireload/components/pagination";
import { Cropper, FULL, type Area } from "../../components/Cropper";
import { ALL_PAGES, AnyPages, anyPagesWrong, pagesOf } from "../../components/pdf/AnyPages";
import { usePictures } from "../../components/pdf/PageGrid";
import { usePagePicture } from "../../components/pdf/usePagePicture";
import { Workspace, type Entry } from "../../components/workspace/Workspace";
import { Pair } from "../../components/layout";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, type ToolProps } from "../shared";

const t = T.tool.cropPdf;
const START: Area = { x: 0.08, y: 0.08, width: 0.84, height: 0.84 };

export default function CropPdf({ tool }: ToolProps) {
  const [area, setArea] = useState(START);
  const [pages, setPages] = useState(ALL_PAGES);
  // Margins in percent are what people think in, and they fit pages of every size.
  const margins = { left: area.x, right: 1 - area.x - area.width, top: area.y, bottom: 1 - area.y - area.height };
  const setMargin = (side: keyof typeof margins, percent: number) => {
    const next = { ...margins, [side]: percent / 100 };
    const width = 1 - next.left - next.right;
    const height = 1 - next.top - next.bottom;
    if (width >= 0.01 && height >= 0.01) setArea({ x: next.left, y: next.top, width, height });
  };
  const field = (side: keyof typeof margins, label: string) => (
    <NumberField fullWidth size="sm" label={label} min={0} max={99} precision={1} endAdornment="%"
      value={Math.round(margins[side] * 1000) / 10} onValueChange={(value) => value !== null && setMargin(side, value)} />
  );
  const isFull = area.width > 0.999 && area.height > 0.999;
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      optionsKey={JSON.stringify([area, pages])}
      blocked={() => (anyPagesWrong(pages) ? T.pages.rangeInvalid : isFull ? t.all : null)}
      stage={({ active }) => <PageCropper key={active!.work.id} entry={active!} area={area} onChange={setArea} />}
      options={() => (
        <>
          <Pair>{field("left", T.crop.x)}{field("right", T.crop.right)}</Pair>
          <Pair>{field("top", T.crop.y)}{field("bottom", T.crop.bottom)}</Pair>
          <AnyPages value={pages} onChange={setPages} />
          <Callout tone="warning">{t.hidden}</Callout>
        </>
      )}
      each={async (entry, context) => [
        pdfOut(entry, "cropped", await runPdf<Blob>("crop",
          { file: entry.work.file, area: isFull ? FULL : area, pages: pagesOf(pages, entry.pdf!.pages) }, { ...context, size: entry.work.size })),
      ]}
    />
  );
}

function PageCropper({ entry, area, onChange }: { entry: Entry; area: Area; onChange(area: Area): void }) {
  const [page, setPage] = useState(0);
  const pictures = usePictures(entry.work.file);
  const { sizes } = entry.pdf!;
  const size = sizes[page]!;
  const src = usePagePicture(pictures, page, size);
  return (
    <figure className="preview">
      <Cropper src={src} imageRatio={size.width / size.height} area={area} onChange={onChange} />
      <figcaption>{sizes.length > 1 && <Pagination size="sm" aria-label={t.page} pageCount={sizes.length} layout="compact" page={page} onPageChange={setPage} />}</figcaption>
    </figure>
  );
}
