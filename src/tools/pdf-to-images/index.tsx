import { useState } from "react";
import { ChoiceList, SliderField } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { ALL_PAGES, AnyPages, AnyPagesGrid, anyPagesProblem, pagesOf } from "../../components/pdf/AnyPages";
import { PdfTool } from "../../components/pdf/PdfTool";
import { noteOnFirst } from "../../components/workspace/entries";
import type { PageImageOptions } from "../../engines/pdf/types";
import { outName, pageSuffix } from "../../lib/names";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.toImages;
const DEFAULTS: Omit<PageImageOptions, "pages"> = { format: "jpg", dpi: 150, quality: 90 };

export default function PdfToImages({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { format, dpi, quality } = settings;
  const [pages, setPages] = useState(ALL_PAGES);
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={[settings, pages]}
      blocked={() => anyPagesProblem(pages)}
      stage={({ active }) => <AnyPagesGrid entry={active} value={pages} onChange={setPages} />}
      options={() => (
        <>
          <ChoiceList label={T.output.format} value={format} onChange={(next) => set({ format: next })}
            options={[{ value: "jpg", label: T.output.formats.jpg }, { value: "png", label: T.output.formats.png }, { value: "webp", label: T.output.formats.webp }]} />
          <ChoiceList label={t.dpi} value={dpi} onChange={(next) => set({ dpi: next })}
            options={[{ value: 96, label: t.screen }, { value: 150, label: t.good }, { value: 300, label: t.print }, { value: 600, label: t.fine }]} />
          {format !== "png" && <SliderField label={T.output.quality} min={10} max={100} value={quality} onChange={(next) => set({ quality: next })} />}
          <AnyPages value={pages} onChange={setPages} />
        </>
      )}
      each={async ({ work, pdf }, run) => {
        const { images, notes } = await runPdf("toImages", { file: work.file, options: { ...settings, pages: pagesOf(pages, pdf.pages) } }, run);
        const files = images.map(({ page, blob }) => ({ name: outName(work.name, pageSuffix(page, pdf.pages), format), blob, kind: format }));
        return noteOnFirst(files, notes.map((note) => T.notes[note]));
      }}
    />
  );
}
