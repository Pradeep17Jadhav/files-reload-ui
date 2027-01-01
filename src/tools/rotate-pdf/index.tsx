import { useState } from "react";
import { ChoiceRadios } from "../../components/fields";
import { ALL_PAGES, AnyPages, AnyPagesGrid, anyPagesProblem, pagesOf } from "../../components/pdf/AnyPages";
import { PdfTool } from "../../components/pdf/PdfTool";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.rotatePdf;

export default function RotatePdf({ tool }: ToolProps) {
  const [turn, setTurn] = useState(90);
  const [pages, setPages] = useState(ALL_PAGES);
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="rotated"
      settings={[turn, pages]}
      blocked={() => anyPagesProblem(pages)}
      make={({ work, pdf }, run) => runPdf("rotate", { file: work.file, turn, pages: pagesOf(pages, pdf.pages) }, run)}
      stage={({ active }) => <AnyPagesGrid entry={active} turn={turn} value={pages} onChange={setPages} />}
      options={() => (
        <>
          <ChoiceRadios label={t.turn} value={turn} onChange={setTurn} options={[{ value: 90, label: t.right }, { value: 180, label: t.half }, { value: 270, label: t.left }]} />
          <AnyPages value={pages} onChange={setPages} />
        </>
      )}
    />
  );
}
