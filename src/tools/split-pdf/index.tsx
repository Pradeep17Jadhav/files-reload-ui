import { useState } from "react";
import { NumberField } from "uireload/components/number-field";
import { Textbox } from "uireload/components/textbox";
import { ChoiceRadios } from "../../components/fields";
import { SelectGrid } from "../../components/pdf/PageGrid";
import { PdfTool } from "../../components/pdf/PdfTool";
import { pdfOut } from "../../components/workspace/entries";
import { padNumber, pageSuffix } from "../../lib/names";
import { chunkPages, formatPages, parseRanges } from "../../lib/pageRanges";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.split;

export default function SplitPdf({ tool }: ToolProps) {
  const [mode, setMode] = useState<"ranges" | "every" | "single">("ranges");
  const [text, setText] = useState("");
  const [every, setEvery] = useState<number | null>(2);
  /** The pages of each new file, or `null` while the choices make no sense. */
  const groupsFor = (count: number): number[][] | null => {
    if (mode === "ranges") return parseRanges(text, count);
    const size = mode === "single" ? 1 : every;
    return size ? chunkPages(count, size) : null;
  };
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={[mode, text, every]}
      blocked={({ active: { pdf } }) => (groupsFor(pdf.pages) ? null : mode === "ranges" && !text.trim() ? t.none : T.pages.rangeWrong(pdf.pages))}
      stage={({ active: { work, pdf } }) => (
        // Clicking pages writes the ranges, which is easier to start with than typing.
        <SelectGrid file={work.file} sizes={pdf.sizes} selected={new Set(mode === "ranges" ? parseRanges(text, pdf.pages)?.flat() : [])}
          onSelect={(pages) => { setMode("ranges"); setText(formatPages(pages)); }} />
      )}
      options={({ active: { pdf: { pages: count } } }) => {
        const wrong = text.trim() !== "" && !parseRanges(text, count);
        return (
          <>
            <ChoiceRadios label={t.mode} value={mode} onChange={setMode}
              options={[{ value: "ranges", label: t.ranges }, { value: "every", label: t.every }, { value: "single", label: t.single }]} />
            {mode === "ranges" && (
              <Textbox fullWidth label={T.pages.range} placeholder="1-3, 4-10" autoComplete="off" value={text} invalid={wrong}
                helperText={wrong ? T.pages.rangeWrong(count) : t.rangesHelp} onValueChange={setText} />
            )}
            {mode === "every" && <NumberField fullWidth label={t.everyLabel} min={1} max={count} value={every} onValueChange={setEvery} />}
          </>
        );
      }}
      each={async (entry, run) => {
        const { pages: count } = entry.pdf;
        const groups = groupsFor(count) ?? [];
        const files = await runPdf("split", { file: entry.work.file, groups }, run);
        return files.map((file, i) => {
          const group = groups[i]!;
          const [first, last] = [group[0]!, group.at(-1)!].map((page) => padNumber(page + 1, count));
          return pdfOut(entry, group.length === 1 ? pageSuffix(group[0]!, count) : `pages-${first}-${last}`, file);
        });
      }}
    />
  );
}
