import { useState } from "react";
import { ALL_PAGES, AnyPages, anyPagesProblem, pagesOf } from "../../components/pdf/AnyPages";
import { PdfTool } from "../../components/pdf/PdfTool";
import { useWatermark } from "../../components/WatermarkOptions";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

export default function WatermarkPdf({ tool }: ToolProps) {
  const { mark, missing, options } = useWatermark(tool.id, { size: 70, opacity: 25, angle: -45, anchor: "mc" });
  const [pages, setPages] = useState(ALL_PAGES);
  return (
    <PdfTool
      tool={tool}
      runLabel={TOOL.watermark.run}
      suffix="watermarked"
      preview
      settings={[mark, pages]}
      blocked={() => missing ?? anyPagesProblem(pages)}
      make={({ work, pdf }, run) => runPdf("watermark", { file: work.file, options: { ...mark, pages: pagesOf(pages, pdf.pages) } }, run)}
      options={() => <>{options}<AnyPages value={pages} onChange={setPages} /></>}
    />
  );
}
