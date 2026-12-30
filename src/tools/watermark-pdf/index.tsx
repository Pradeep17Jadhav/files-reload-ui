import { useState } from "react";
import { useSettings } from "../../components/hooks";
import { ALL_PAGES, AnyPages, anyPagesWrong, pagesOf } from "../../components/pdf/AnyPages";
import { PdfPreview } from "../../components/pdf/PdfPreview";
import { WATERMARK_DEFAULTS, watermarkMissing, WatermarkOptions, type WatermarkContent } from "../../components/WatermarkOptions";
import { Workspace, type Entry } from "../../components/workspace/Workspace";
import type { PdfWatermarkOptions } from "../../engines/pdf/types";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, type ToolProps } from "../shared";

export default function WatermarkPdf({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { ...WATERMARK_DEFAULTS, size: 70, opacity: 25, angle: -45, anchor: "mc" as const } as typeof WATERMARK_DEFAULTS);
  const [content, setContent] = useState<WatermarkContent>({ text: "", image: null });
  const [pages, setPages] = useState(ALL_PAGES);
  const optionsFor = (entry: Entry): PdfWatermarkOptions => ({
    ...settings, text: content.text, image: settings.kind === "image" ? content.image : null, pages: pagesOf(pages, entry.pdf!.pages),
  });
  const missing = watermarkMissing(settings, content);
  const optionsKey = JSON.stringify([settings, content.text, content.image?.size, pages]);
  return (
    <Workspace
      tool={tool}
      runLabel={T.tool.watermark.run}
      optionsKey={optionsKey}
      blocked={() => missing ?? (anyPagesWrong(pages) ? T.pages.rangeInvalid : null)}
      stage={({ active }) => (
        <PdfPreview key={active!.work.id} start={{ file: active!.work.file, sizes: active!.pdf!.sizes }} bytes={active!.work.size} previewKey={optionsKey}
          make={missing ? null : (options) => runPdf<Blob>("watermark", { file: active!.work.file, options: optionsFor(active!) }, options)} />
      )}
      options={() => (
        <>
          <WatermarkOptions settings={settings} onSettings={set} content={content} onContent={setContent} />
          <AnyPages value={pages} onChange={setPages} />
        </>
      )}
      each={async (entry, context) => [
        pdfOut(entry, "watermarked", await runPdf<Blob>("watermark", { file: entry.work.file, options: optionsFor(entry) }, { ...context, size: entry.work.size })),
      ]}
    />
  );
}
