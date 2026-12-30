import { useState } from "react";
import { ColorPicker } from "uireload/components/color-picker";
import { NumberField } from "uireload/components/number-field";
import { Select } from "uireload/components/select";
import { AnchorPicker } from "../../components/AnchorPicker";
import { useSettings } from "../../components/hooks";
import { ALL_PAGES, AnyPages, anyPagesWrong, pagesOf } from "../../components/pdf/AnyPages";
import { PdfPreview } from "../../components/pdf/PdfPreview";
import { Workspace, type Entry } from "../../components/workspace/Workspace";
import type { Anchor } from "../../engines/image/types";
import type { NumberStyle, PageNumberOptions } from "../../engines/pdf/types";
import { Pair } from "../../components/layout";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, type ToolProps } from "../shared";

const t = T.tool.numbers;

export default function PageNumbers({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { anchor: "bc" as Anchor, style: "n" as NumberStyle, size: 11, margin: 28, color: "#333333" });
  const [start, setStart] = useState<number | null>(1);
  const [pages, setPages] = useState(ALL_PAGES);
  const optionsFor = (entry: Entry): PageNumberOptions => {
    const { pages: count } = entry.pdf!;
    return { ...settings, start: start ?? 1, pages: pagesOf(pages, count) ?? Array.from({ length: count }, (_, i) => i) };
  };
  const optionsKey = JSON.stringify([settings, start, pages]);
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      optionsKey={optionsKey}
      blocked={() => (anyPagesWrong(pages) ? T.pages.rangeInvalid : null)}
      stage={({ active }) => (
        <PdfPreview key={active!.work.id} start={{ file: active!.work.file, sizes: active!.pdf!.sizes }} bytes={active!.work.size} previewKey={optionsKey} make={(options) => runPdf<Blob>("numbers", { file: active!.work.file, options: optionsFor(active!) }, options)} />
      )}
      options={() => (
        <>
          <Select fullWidth label={t.style} value={settings.style} onValueChange={(style: string) => set({ style: style as NumberStyle })}
            options={(Object.keys(t.styles) as NumberStyle[]).map((value) => ({ value, label: t.styles[value] }))} />
          <AnchorPicker value={settings.anchor} onChange={(anchor) => set({ anchor })} />
          <NumberField fullWidth label={t.start} min={0} max={99999} value={start} onValueChange={setStart} />
          <AnyPages value={pages} onChange={setPages} />
          <Pair>
            <NumberField fullWidth label={t.size} min={5} max={72} value={settings.size} endAdornment="pt" onValueChange={(size) => size && set({ size })} />
            <NumberField fullWidth label={t.margin} min={0} max={200} value={settings.margin} endAdornment="pt" onValueChange={(margin) => margin !== null && set({ margin })} />
          </Pair>
          <ColorPicker label={t.color} value={settings.color} onValueChange={(color) => color && set({ color })} />
        </>
      )}
      each={async (entry, context) => [
        pdfOut(entry, "numbered", await runPdf<Blob>("numbers", { file: entry.work.file, options: optionsFor(entry) }, { ...context, size: entry.work.size })),
      ]}
    />
  );
}
