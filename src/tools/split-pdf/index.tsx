import { useState } from "react";
import { NumberField } from "uireload/components/number-field";
import { RadioGroup } from "uireload/components/radio-group";
import { Textbox } from "uireload/components/textbox";
import { SelectGrid } from "../../components/pdf/PageGrid";
import { Workspace } from "../../components/workspace/Workspace";
import { outName, padNumber } from "../../lib/names";
import { chunkPages, formatPages, parseRanges } from "../../lib/pageRanges";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../shared";

type Mode = "ranges" | "every" | "single";
const t = T.tool.split;

export default function SplitPdf({ tool }: ToolProps) {
  const [mode, setMode] = useState<Mode>("ranges");
  const [text, setText] = useState("");
  const [every, setEvery] = useState<number | null>(2);
  const groupsFor = (count: number): number[][] | null =>
    mode === "single" ? chunkPages(count, 1) : mode === "every" ? (every ? chunkPages(count, every) : null) : parseRanges(text, count);
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      optionsKey={`${mode}|${text}|${every}`}
      blocked={({ active }) => (groupsFor(active!.pdf!.pages) ? null : T.pages.rangeWrong(active!.pdf!.pages))}
      stage={({ active }) => {
        const chosen = new Set(mode === "ranges" ? (parseRanges(text, active!.pdf!.pages) ?? []).flat() : []);
        // Clicking pages writes the ranges, which is easier to start with than typing.
        return <SelectGrid file={active!.work.file} sizes={active!.pdf!.sizes} selected={chosen}
          onSelect={(pages) => { setMode("ranges"); setText(formatPages(pages)); }} />;
      }}
      options={({ active }) => {
        const count = active!.pdf!.pages;
        const wrong = text.trim() !== "" && !parseRanges(text, count);
        return (
          <>
            <RadioGroup label={t.mode} value={mode} onValueChange={(value) => value && setMode(value as Mode)}
              options={[{ value: "ranges", label: t.ranges }, { value: "every", label: t.every }, { value: "single", label: t.single }]} />
            {mode === "ranges" && (
              <Textbox fullWidth label={T.pages.range} placeholder="1-3, 4-10" autoComplete="off" value={text} invalid={wrong}
                helperText={wrong ? T.pages.rangeWrong(count) : t.rangesHelp} onValueChange={setText} />
            )}
            {mode === "every" && <NumberField fullWidth label={t.everyLabel} min={1} max={count} value={every} onValueChange={setEvery} />}
          </>
        );
      }}
      each={async ({ work, pdf }, context) => {
        const groups = groupsFor(pdf!.pages) ?? [];
        const blobs = await runPdf<Blob[]>("split", { file: work.file, groups }, { ...context, size: work.size });
        return blobs.map((blob, i) => {
          const group = groups[i]!;
          const first = padNumber(group[0]! + 1, pdf!.pages);
          const last = padNumber(group.at(-1)! + 1, pdf!.pages);
          return { name: outName(work.name, group.length === 1 ? `page-${first}` : `pages-${first}-${last}`, "pdf"), blob, kind: "pdf" as const };
        });
      }}
    />
  );
}
