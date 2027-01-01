import { useState } from "react";
import { ChoiceButtons, SliderField } from "../../components/fields";
import { OnNewFiles, useSettings } from "../../components/hooks";
import { ALL_PAGES, AnyPages, anyPagesProblem, pagesOf } from "../../components/pdf/AnyPages";
import { PageSizeFields } from "../../components/pdf/PageSizeFields";
import { PdfTool } from "../../components/pdf/PdfTool";
import { usePagePicture, usePictures } from "../../components/pdf/usePagePicture";
import { Shortcuts } from "../../components/Shortcuts";
import { SizeFrame } from "../../components/SizeFrame";
import { Pager, StageFigure } from "../../components/Stage";
import { ZoomHint } from "../../components/Zoom";
import type { PdfEntry } from "../../components/workspace/entries";
import type { PageResize, PageSize } from "../../engines/pdf/types";
import { swapSides } from "../../lib/geometry";
import { countTo } from "../../lib/lists";
import { clamp } from "../../lib/numbers";
import { MAX_PAGE, MIN_PAGE, pageOnScreen, toUnit } from "../../lib/pageSize";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.resizePdf;
const PERCENTS = [50, 71, 75, 125, 141, 200].map((percent) => ({ value: percent, label: `${percent}%` }));

const scaled = ({ width, height }: PageSize, percent: number): PageSize => {
  const scale = clamp(percent / 100, MIN_PAGE / Math.min(width, height), MAX_PAGE / Math.max(width, height));
  return { width: width * scale, height: height * scale };
};
const inMm = ({ width, height }: PageSize) => T.pages.size(toUnit(width, "mm"), toUnit(height, "mm"));

export default function ResizePdf({ tool }: ToolProps) {
  const [{ mode }, set] = useSettings(tool.id, { mode: "size" as "size" | "percent" });
  const [percent, setPercent] = useState(100);
  const [size, setSize] = useState<PageSize | null>(null);
  const [pages, setPages] = useState(ALL_PAGES);
  const [page, setPage] = useState(0);

  /** The new size of a page. A page that lies on its side gets the paper on its side too. */
  const sizeFor = (now: PageSize): PageSize => {
    if (mode === "percent") return scaled(now, percent);
    if (!size) return now;
    return (now.width > now.height) === (size.width > size.height) || now.width === now.height ? size : swapSides(size);
  };
  const resize = ({ pdf }: PdfEntry): PageResize[] => (pagesOf(pages, pdf.pages) ?? countTo(pdf.pages)).map((index) => ({ page: index, ...sizeFor(pdf.sizes[index]!) }));
  const shown = ({ pdf }: PdfEntry) => Math.min(page, pdf.pages - 1);

  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="resized"
      settings={[mode, percent, size, pages]}
      blocked={() => ((mode === "size" ? !size : percent === 100) ? t.none : anyPagesProblem(pages))}
      make={(entry, run) => runPdf("resize", { file: entry.work.file, resize: resize(entry) }, run)}
      stage={({ active }) => (
        <PageStage entry={active} page={shown(active)} onPage={setPage} sizeFor={sizeFor}
          onSize={(next, original) => (mode === "percent" ? setPercent(clamp(Math.round((next.width / original.width) * 100), 10, 400)) : setSize(next))} lock={mode === "percent"} />
      )}
      background={({ ready }) => <OnNewFiles entries={ready} run={() => { setSize(null); setPercent(100); }} />}
      options={({ active }) => {
        const original = active.pdf.sizes[shown(active)]!;
        return (
          <>
            <ChoiceButtons label={t.mode} value={mode} onChange={(next) => set({ mode: next })} options={[{ value: "size", label: t.size }, { value: "percent", label: TOOL.resize.percent }]} />
            {mode === "size"
              ? <PageSizeFields title={T.pages.page(shown(active) + 1)} original={original} value={size && sizeFor(original)} onChange={setSize} />
              : (
                <>
                  <SliderField label={TOOL.resize.scale} min={10} max={400} unit="%" value={percent} onChange={setPercent} />
                  <Shortcuts label={TOOL.resize.common} options={PERCENTS} selected={[percent]} onPress={(next) => setPercent(Number(next))} />
                </>
              )}
            <AnyPages value={pages} onChange={setPages} />
          </>
        );
      }}
    />
  );
}

interface StageProps {
  entry: PdfEntry;
  page: number;
  lock: boolean;
  onPage(page: number): void;
  sizeFor(now: PageSize): PageSize;
  onSize(size: PageSize, original: PageSize): void;
}

/** One page with handles. What is on it keeps its shape, as in the result. */
function PageStage({ entry: { work, pdf }, page, lock, onPage, sizeFor, onSize }: StageProps) {
  const original = pdf.sizes[page]!;
  const size = sizeFor(original);
  const src = usePagePicture(usePictures(work.file), page, original);
  return (
    <StageFigure busy={!src} caption={<>{pdf.pages > 1 && <Pager count={pdf.pages} page={page} onPage={onPage} />}<ZoomHint>{T.zoom.size}</ZoomHint></>}>
      <SizeFrame paper scale={pageOnScreen({ width: 1, height: 1 }).width} src={src} original={original} size={size} lock={lock} smallest={MIN_PAGE} largest={MAX_PAGE} label={[...new Set([inMm(original), inMm(size)])].join(" → ")} onChange={(next) => onSize(next, original)} />
    </StageFigure>
  );
}
