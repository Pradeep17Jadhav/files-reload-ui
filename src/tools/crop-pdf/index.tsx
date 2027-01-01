import { useState } from "react";
import { Callout } from "uireload/components/callout";
import { NumberField } from "uireload/components/number-field";
import { Cropper } from "../../components/Cropper";
import { Pair } from "../../components/layout";
import { ALL_PAGES, AnyPages, anyPagesProblem, pagesOf } from "../../components/pdf/AnyPages";
import { PdfTool } from "../../components/pdf/PdfTool";
import { usePagePicture, usePictures } from "../../components/pdf/usePagePicture";
import { Pager, StageFigure } from "../../components/Stage";
import { ZoomHint } from "../../components/Zoom";
import type { PdfEntry } from "../../components/workspace/entries";
import type { Area } from "../../lib/geometry";
import { pageOnScreen } from "../../lib/pageSize";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.cropPdf;
const START: Area = { x: 0.08, y: 0.08, width: 0.84, height: 0.84 };

export default function CropPdf({ tool }: ToolProps) {
  const [area, setArea] = useState(START);
  const [pages, setPages] = useState(ALL_PAGES);
  const isFull = area.width > 0.999 && area.height > 0.999;
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="cropped"
      settings={[area, pages]}
      blocked={() => anyPagesProblem(pages) ?? (isFull ? t.all : null)}
      make={({ work, pdf }, run) => runPdf("crop", { file: work.file, area, pages: pagesOf(pages, pdf.pages) }, run)}
      stage={({ active }) => <PageCropper entry={active} area={area} onChange={setArea} />}
      options={() => (
        <>
          <MarginFields area={area} onChange={setArea} />
          <AnyPages value={pages} onChange={setPages} />
          <Callout tone="warning">{t.hidden}</Callout>
        </>
      )}
    />
  );
}

/** Margins in percent are what people think in, and they fit pages of every size. */
function MarginFields({ area, onChange }: { area: Area; onChange(area: Area): void }) {
  const margins = { left: area.x, right: 1 - area.x - area.width, top: area.y, bottom: 1 - area.y - area.height };
  const field = (side: keyof typeof margins, label: string) => (
    <NumberField fullWidth size="sm" label={label} min={0} max={99} precision={1} endAdornment="%" value={Math.round(margins[side] * 1000) / 10}
      onValueChange={(percent) => {
        if (percent === null) return;
        const next = { ...margins, [side]: percent / 100 };
        const [width, height] = [1 - next.left - next.right, 1 - next.top - next.bottom];
        if (width >= 0.01 && height >= 0.01) onChange({ x: next.left, y: next.top, width, height });
      }} />
  );
  return (
    <>
      <Pair>{field("left", T.crop.x)}{field("right", T.crop.right)}</Pair>
      <Pair>{field("top", T.crop.y)}{field("bottom", T.crop.bottom)}</Pair>
    </>
  );
}

function PageCropper({ entry, area, onChange }: { entry: PdfEntry; area: Area; onChange(area: Area): void }) {
  const [page, setPage] = useState(0);
  const { sizes } = entry.pdf;
  const size = sizes[page]!;
  const src = usePagePicture(usePictures(entry.work.file), page, size);
  return (
    <StageFigure caption={<>{sizes.length > 1 && <Pager label={t.page} count={sizes.length} page={page} onPage={setPage} />}<ZoomHint>{T.zoom.crop}</ZoomHint></>}>
      <Cropper src={src} size={pageOnScreen(size)} area={area} onChange={onChange} />
    </StageFigure>
  );
}
