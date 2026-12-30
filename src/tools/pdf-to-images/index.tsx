import { useState } from "react";
import { Select } from "uireload/components/select";
import { Slider } from "uireload/components/slider";
import { useSettings } from "../../components/hooks";
import { ALL_PAGES, AnyPages, anyPagesWrong, pagesOf } from "../../components/pdf/AnyPages";
import { AnyPagesGrid } from "../../components/pdf/AnyPagesGrid";
import { Workspace } from "../../components/workspace/Workspace";
import type { PageImageOptions, PdfNote } from "../../engines/pdf/types";
import { outName, padNumber } from "../../lib/names";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../shared";

const t = T.tool.toImages;

export default function PdfToImages({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { format: "jpg" as PageImageOptions["format"], dpi: 150, quality: 90 });
  const [pages, setPages] = useState(ALL_PAGES);
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      optionsKey={JSON.stringify([settings, pages])}
      blocked={() => (anyPagesWrong(pages) ? T.pages.rangeInvalid : null)}
      stage={({ active }) => <AnyPagesGrid key={active!.work.id} file={active!.work.file} pdf={active!.pdf!} value={pages} onChange={setPages} />}
      options={() => (
        <>
          <Select fullWidth label={T.output.format} value={settings.format} onValueChange={(format: string) => set({ format: format as PageImageOptions["format"] })}
            options={[{ value: "jpg", label: "JPG" }, { value: "png", label: "PNG" }, { value: "webp", label: "WebP" }]} />
          <Select fullWidth label={t.dpi} value={String(settings.dpi)} onValueChange={(dpi: string) => set({ dpi: Number(dpi) })}
            options={[{ value: "96", label: t.screen }, { value: "150", label: t.good }, { value: "300", label: t.print }, { value: "600", label: t.fine }]} />
          {settings.format !== "png" && (
            <Slider label={T.output.quality} min={10} max={100} value={[settings.quality]} onValueChange={([quality]) => set({ quality: quality! })} />
          )}
          <AnyPages value={pages} onChange={setPages} />
        </>
      )}
      each={async ({ work, pdf }, context) => {
        const options: PageImageOptions = { ...settings, pages: pagesOf(pages, pdf!.pages) };
        const { images, pageCount, notes } = await runPdf<{ images: { page: number; blob: Blob }[]; pageCount: number; notes: PdfNote[] }>(
          "toImages", { file: work.file, options }, { ...context, size: work.size });
        return images.map(({ page, blob }, i) => ({
          name: outName(work.name, `page-${padNumber(page + 1, pageCount)}`, settings.format), blob, kind: settings.format,
          notes: i === 0 ? notes.map((note) => T.notes[note]) : [],
        }));
      }}
    />
  );
}
