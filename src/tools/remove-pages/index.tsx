import { Text } from "uireload/components/text";
import { PdfTool } from "../../components/pdf/PdfTool";
import { usePageSelection } from "../../components/pdf/usePageSelection";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.remove;

export default function RemovePages({ tool }: ToolProps) {
  const selection = usePageSelection({ removing: true });
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="pages-removed"
      settings={selection.settings}
      blocked={({ active }) => {
        const { size } = selection.chosen(active);
        return size === 0 ? t.none : size === active.pdf.pages ? t.all : null;
      }}
      stage={({ active }) => selection.grid(active)}
      options={({ active }) => (
        <>
          {selection.field(active)}
          <Text size="sm" tone="muted">{t.order}</Text>
        </>
      )}
      make={async (entry, run) => {
        const keep = selection.order(entry).filter((page) => !selection.chosen(entry).has(page));
        const [file] = await runPdf("split", { file: entry.work.file, groups: [keep] }, run);
        return file!;
      }}
    />
  );
}
