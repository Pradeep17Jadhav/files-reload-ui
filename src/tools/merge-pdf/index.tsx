import { useState } from "react";
import { Select } from "uireload/components/select";
import { useSettings } from "../../components/hooks";
import { PageSizeFields } from "../../components/pdf/PageSizeFields";
import { PdfPreview } from "../../components/pdf/PdfPreview";
import { usePageSizes } from "../../components/pdf/usePageSizes";
import { Workspace, type Entry } from "../../components/workspace/Workspace";
import type { MergePart, PageLayout, PageSize } from "../../engines/pdf/types";
import type { ImageKind } from "../../lib/fileType";
import { picturePage } from "../../lib/pageSize";
import { T } from "../../text/en";
import { plainOrigin, runPdf, toSource } from "../../workers/clients";
import type { RunOptions } from "../../workers/pool";
import type { ToolProps } from "../shared";

const t = T.tool.merge;
type PicturePaper = "match" | PageLayout["paper"];

/** The page of a picture: like the pages around it, unless the person wants something else. */
function layoutFor(paper: PicturePaper, entries: Entry[]): PageLayout {
  const like = paper === "match" ? entries.find((entry) => entry.pdf)?.pdf!.sizes[0] : undefined;
  return { paper: paper === "match" ? "a4" : paper, orientation: "auto", margin: 0, fit: "contain", custom: like };
}
const pagesIn = (entry: Entry): number => entry.pdf?.pages ?? 1;
const sizeIn = (entry: Entry, page: number, layout: PageLayout): PageSize =>
  entry.pdf ? entry.pdf.sizes[page]! : picturePage(entry.image!.width, entry.image!.height, layout);

export default function MergePdf({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { paper: "match" as PicturePaper });
  const sizes = usePageSizes();
  /** The page looked at, inside the active file. */
  const [seen, setSeen] = useState({ id: "", page: 0 });

  const merge = async (entries: Entry[], options: RunOptions): Promise<Blob> => {
    const layout = layoutFor(settings.paper, entries);
    const transfer: Transferable[] = [];
    const parts = await Promise.all(entries.map(async ({ work }): Promise<MergePart> => {
      if (work.kind === "pdf") return { type: "pdf", data: work.file };
      const drawn = await toSource({ ...plainOrigin(work), kind: work.kind as ImageKind });
      transfer.push(...drawn.transfer);
      return { type: "image", source: drawn.source, layout };
    }));
    const size = entries.reduce((sum, entry) => sum + entry.work.size, 0);
    return runPdf<Blob>("merge", { parts, resize: sizes.list(entries, pagesIn) }, { ...options, transfer, size });
  };
  const optionsKey = `${settings.paper}|${sizes.key}`;

  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      reorder
      minFiles={2}
      optionsKey={optionsKey}
      stage={({ ready, active, activate }) => {
        const before = ready.slice(0, ready.indexOf(active!)).reduce((sum, entry) => sum + pagesIn(entry), 0);
        return (
          <PdfPreview
            newPages
            previewKey={`${optionsKey}|${ready.map(({ work }) => [work.id, work.page, work.svgWidth]).join()}`}
            bytes={ready.reduce((sum, entry) => sum + entry.work.size, 0)}
            make={(options) => merge(ready, options)}
            page={before + (seen.id === active!.work.id ? seen.page : 0)}
            onPage={(page) => {
              let rest = page;
              const entry = ready.find((candidate) => {
                if (rest < pagesIn(candidate)) return true;
                rest -= pagesIn(candidate);
                return false;
              });
              if (!entry) return;
              activate(entry.work.id);
              setSeen({ id: entry.work.id, page: rest });
            }}
          />
        );
      }}
      options={({ ready, active }) => {
        const entry = active!;
        const { id, name } = entry.work;
        const page = seen.id === id ? seen.page : 0;
        const layout = layoutFor(settings.paper, ready);
        return (
          <>
            {ready.some((one) => one.image) && (
              <Select fullWidth label={t.pictures} value={settings.paper} onValueChange={(paper: string) => set({ paper: paper as PicturePaper })}
                options={[
                  { value: "match", label: t.match }, { value: "a4", label: T.tool.fromImages.a4 }, { value: "letter", label: T.tool.fromImages.letter },
                  { value: "image", label: T.tool.fromImages.asImage },
                ]} />
            )}
            <PageSizeFields
              title={T.pageSize.title(entry.pdf && entry.pdf.pages > 1 ? `${name}, ${T.pages.page(page + 1)}` : name)}
              original={sizeIn(entry, page, layout)}
              value={sizes.get(id, page)}
              onChange={(size) => sizes.set(id, page, size)}
              onAll={(size) => sizes.setAll(ready, pagesIn, size)}
            />
          </>
        );
      }}
      all={async (entries, context) => [{ name: `${t.name}.pdf`, blob: await merge(entries, context), kind: "pdf" }]}
    />
  );
}
