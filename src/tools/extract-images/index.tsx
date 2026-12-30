import { useState } from "react";
import { Callout } from "uireload/components/callout";
import { Switch } from "uireload/components/switch";
import { PdfTool } from "../../components/pdf/PdfTool";
import { outName, padNumber } from "../../lib/names";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.extractImages;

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
        return pictures.map(({ page, blob, kind }, i) => {
          const number = (onPage.get(page) ?? 0) + 1;
          onPage.set(page, number);
          return {
            name: outName(work.name, `page-${padNumber(page + 1, pdf.pages)}-image-${number}`, kind), blob, kind,
            notes: i === 0 && skipped ? [T.notes["pictures-skipped"]] : [],
          };
        });
      }}
    />
  );
}
