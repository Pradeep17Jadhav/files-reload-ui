import { useState } from "react";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { PdfTool } from "../../components/pdf/PdfTool";
import { usePageSelection } from "../../components/pdf/usePageSelection";
import { pdfOut } from "../../components/workspace/entries";
import { padNumber } from "../../lib/names";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.extract;

export default function ExtractPages({ tool }: ToolProps) {
  const selection = usePageSelection();
  const [separate, setSeparate] = useState(false);
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={[selection.settings, separate]}
      blocked={({ active }) => (selection.chosen(active).size ? null : t.none)}
      stage={({ active }) => selection.grid(active)}
      options={({ active }) => (
        <>
          {selection.field(active)}
          <Text size="sm" tone="muted">{t.order}</Text>
          <Switch label={t.separate} checked={separate} onCheckedChange={setSeparate} />
        </>
      )}
      each={async (entry, run) => {
        const pages = selection.order(entry).filter((page) => selection.chosen(entry).has(page));
        const files = await runPdf("split", { file: entry.work.file, groups: separate ? pages.map((page) => [page]) : [pages] }, run);
        return files.map((file, i) => pdfOut(entry, separate ? `page-${padNumber(pages[i]! + 1, entry.pdf.pages)}` : "extracted", file));
      }}
    />
  );
}
