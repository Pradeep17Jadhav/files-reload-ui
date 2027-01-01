import { useState } from "react";
import { NumberField } from "uireload/components/number-field";
import { AnchorPicker } from "../../components/AnchorPicker";
import { ChoiceList, choicesOf, ColorField } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { Pair } from "../../components/layout";
import { ALL_PAGES, AnyPages, anyPagesProblem, pagesOf } from "../../components/pdf/AnyPages";
import { PdfTool } from "../../components/pdf/PdfTool";
import type { PageNumberOptions } from "../../engines/pdf/types";
import { countTo } from "../../lib/lists";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.numbers;
const DEFAULTS: Omit<PageNumberOptions, "pages" | "start"> = { anchor: "bc", style: "n", size: 11, margin: 28, color: "#333333" };
const STYLES = choicesOf(t.styles);

export default function PageNumbers({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const [start, setStart] = useState<number | null>(1);
  const [pages, setPages] = useState(ALL_PAGES);
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="numbered"
      preview
      settings={[settings, start, pages]}
      blocked={() => anyPagesProblem(pages)}
      make={({ work, pdf }, run) =>
        runPdf("numbers", { file: work.file, options: { ...settings, start: start ?? 1, pages: pagesOf(pages, pdf.pages) ?? countTo(pdf.pages) } }, run)}
      options={() => (
        <>
          <ChoiceList label={t.style} value={settings.style} options={STYLES} onChange={(style) => set({ style })} />
          <AnchorPicker value={settings.anchor} onChange={(anchor) => set({ anchor })} />
          <NumberField fullWidth label={t.start} min={0} max={99999} value={start} onValueChange={setStart} />
          <AnyPages value={pages} onChange={setPages} />
          <Pair>
            <NumberField fullWidth label={t.size} min={5} max={72} value={settings.size} endAdornment="pt" onValueChange={(size) => size && set({ size })} />
            <NumberField fullWidth label={t.margin} min={0} max={200} value={settings.margin} endAdornment="pt" onValueChange={(margin) => margin !== null && set({ margin })} />
          </Pair>
          <ColorField value={settings.color} onChange={(color) => set({ color })} />
        </>
      )}
    />
  );
}
