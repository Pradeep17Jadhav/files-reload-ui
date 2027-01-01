import { useState } from "react";
import { Callout } from "uireload/components/callout";
import { Switch } from "uireload/components/switch";
import { PdfTool } from "../../components/pdf/PdfTool";
import { noteOnFirst } from "../../components/workspace/entries";
import { outName, pageSuffix } from "../../lib/names";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.extractImages;

export default function ExtractImages({ tool }: ToolProps) {
  const [small, setSmall] = useState(false);
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={small}
      options={() => (
        <>
          <Switch label={t.small} helperText={t.smallHelp} checked={small} onCheckedChange={setSmall} />
          <Callout>{t.note}</Callout>
        </>
      )}
      each={async ({ work, pdf }, run) => {
        const { pictures, skipped } = await runPdf("pictures", { file: work.file, small }, run);
        const onPage = new Map<number, number>();
        const files = pictures.map(({ page, blob, kind }) => {
          const number = (onPage.get(page) ?? 0) + 1;
          onPage.set(page, number);
          return { name: outName(work.name, `${pageSuffix(page, pdf.pages)}-image-${number}`, kind), blob, kind };
        });
        return noteOnFirst(files, skipped ? [T.notes["pictures-skipped"]] : []);
      }}
    />
  );
}
