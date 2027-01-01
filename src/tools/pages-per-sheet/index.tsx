import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { ChoiceList, ChoiceRadios, choicesOf } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { PdfTool } from "../../components/pdf/PdfTool";
import { Shortcuts } from "../../components/Shortcuts";
import { PAPERS, type Paper } from "../../lib/pageSize";
import { PER_SHEET, type SheetLayout } from "../../lib/sheets";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.sheets;
const DEFAULTS: SheetLayout & { paper: Paper } = { paper: "a4", count: 2, order: "normal", margin: 14, gap: 14, lines: false };

export default function PagesPerSheet({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { paper, ...layout } = settings;
  const booklet = layout.order === "booklet";
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix={booklet ? "booklet" : "sheets"}
      preview
      newPages
      settings={settings}
      make={({ work }, run) => runPdf("sheets", { file: work.file, paper: PAPERS[paper], layout: { ...layout, count: booklet ? 2 : layout.count } }, run)}
      options={() => (
        <>
          <ChoiceRadios label={t.order} value={layout.order} options={choicesOf(t.orders)} onChange={(order) => set({ order })} />
          {booklet
            ? <Text size="sm" tone="muted">{t.booklet}</Text>
            : <Shortcuts label={t.count} options={PER_SHEET.map((count) => ({ value: count, label: String(count) }))} selected={[layout.count]} onPress={(count) => set({ count })} />}
          <ChoiceList label={t.paper} value={paper} options={choicesOf(T.papers)} onChange={(next) => set({ paper: next })} />
          <ChoiceRadios look="row" label={t.margin} value={layout.margin} onChange={(margin) => set({ margin, gap: margin })}
            options={[{ value: 0, label: TOOL.fromImages.none }, { value: 14, label: TOOL.fromImages.small }, { value: 36, label: TOOL.fromImages.large }]} />
          <Switch label={t.lines} checked={layout.lines} onCheckedChange={(lines) => set({ lines })} />
        </>
      )}
    />
  );
}
