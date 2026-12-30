import { useState } from "react";
import { RadioGroup } from "uireload/components/radio-group";
import { ALL_PAGES, AnyPages, anyPagesWrong, pagesOf } from "../../components/pdf/AnyPages";
import { AnyPagesGrid } from "../../components/pdf/AnyPagesGrid";
import { Workspace } from "../../components/workspace/Workspace";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, type ToolProps } from "../shared";

const t = T.tool.rotatePdf;

export default function RotatePdf({ tool }: ToolProps) {
  const [turn, setTurn] = useState("90");
  const [pages, setPages] = useState(ALL_PAGES);
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      optionsKey={JSON.stringify([turn, pages])}
      blocked={() => (anyPagesWrong(pages) ? T.pages.rangeInvalid : null)}
      stage={({ active }) => (
        <AnyPagesGrid key={active!.work.id} file={active!.work.file} pdf={active!.pdf!} turn={Number(turn)} value={pages} onChange={setPages} />
      )}
      options={() => (
        <>
          <RadioGroup label={t.turn} value={turn} onValueChange={(value) => value && setTurn(value)}
            options={[{ value: "90", label: t.right }, { value: "180", label: t.half }, { value: "270", label: t.left }]} />
          <AnyPages value={pages} onChange={setPages} />
        </>
      )}
      each={async (entry, context) => [
        pdfOut(entry, "rotated", await runPdf<Blob>("rotate",
          { file: entry.work.file, turn: Number(turn), pages: pagesOf(pages, entry.pdf!.pages) }, { ...context, size: entry.work.size })),
      ]}
    />
  );
}
