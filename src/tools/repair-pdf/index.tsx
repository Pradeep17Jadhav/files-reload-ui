import { Callout } from "uireload/components/callout";
import { PdfPreview } from "../../components/pdf/PdfPreview";
import { pdfOut } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.repair;

export default function RepairPdf({ tool }: ToolProps) {
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      settings={null}
      stage={({ active: { work } }) => (
        <PdfPreview key={work.id} newPages previewKey={work.id} bytes={work.size} make={async (run) => (await runPdf("repair", { file: work.file }, run)).blob} />
      )}
      options={() => <Callout tone="warning">{t.promise}</Callout>}
      each={async (entry, run) => {
        const { blob, notes } = await runPdf("repair", { file: entry.work.file }, run);
        return [pdfOut(entry, "repaired", blob, notes)];
      }}
    />
  );
}
