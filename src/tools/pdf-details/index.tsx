import { useState } from "react";
import { KeyValueList } from "uireload/components/key-value-list";
import { Switch } from "uireload/components/switch";
import { Textbox } from "uireload/components/textbox";
import { useFileState } from "../../components/hooks";
import { PdfTool } from "../../components/pdf/PdfTool";
import { PdfViewer } from "../../components/pdf/PdfViewer";
import { useFileData } from "../../components/pdf/useFileData";
import { pdfOut } from "../../components/workspace/entries";
import type { PdfDetails as Details } from "../../engines/pdf/types";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.details;
const KEYS = Object.keys(t.names) as (keyof Details)[];
const dateText = (date: number | null) => (date === null ? t.unknown : new Date(date).toLocaleString());

export default function PdfDetails({ tool }: ToolProps) {
  const data = useFileData("details");
  /** Only what a person changed. */
  const edits = useFileState<Partial<Details>>(() => ({}));
  const [none, setNone] = useState(false);
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={[edits.all, none]}
      blocked={({ active }) => data.problem(active)}
      stage={({ active }) => (
        <>
          {data.reader(active)}
          <PdfViewer file={active.work.file} sizes={active.pdf.sizes} />
        </>
      )}
      options={({ active }) => {
        const read = data.of(active);
        if (!read) return null;
        const details = { ...read.details, ...edits.of(active) };
        return (
          <>
            <Switch label={t.removeAll} helperText={t.removeAllHelp} checked={none} onCheckedChange={setNone} />
            {!none && (
              <>
                {KEYS.map((key) => (
                  <Textbox key={key} fullWidth size="sm" autoComplete="off" label={t.names[key]} value={details[key]} onValueChange={(text) => edits.set(active, (now) => ({ ...now, [key]: text }))} />
                ))}
                <KeyValueList size="sm" items={[{ id: "created", label: t.created, value: dateText(read.dates.created) }, { id: "changed", label: t.changed, value: dateText(read.dates.changed) }]} />
              </>
            )}
          </>
        );
      }}
      each={async (entry, run) => {
        const details = none ? null : { ...data.of(entry)!.details, ...edits.of(entry) };
        return [pdfOut(entry, none ? "no-details" : "details", await runPdf("setDetails", { file: entry.work.file, details }, run))];
      }}
    />
  );
}
