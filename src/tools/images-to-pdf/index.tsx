import { RadioGroup } from "uireload/components/radio-group";
import { Select } from "uireload/components/select";
import { useSettings } from "../../components/hooks";
import { PageSizeFields } from "../../components/pdf/PageSizeFields";
import { PdfPreview } from "../../components/pdf/PdfPreview";
import { usePageSizes } from "../../components/pdf/usePageSizes";
import { Workspace, type Entry } from "../../components/workspace/Workspace";
import type { PageLayout, PaperSize } from "../../engines/pdf/types";
import { baseName } from "../../lib/names";
import { picturePage } from "../../lib/pageSize";
import { T } from "../../text/en";
import { plainOrigin, runPdf, toSource } from "../../workers/clients";
import type { RunOptions } from "../../workers/pool";
import type { ToolProps } from "../shared";

const t = T.tool.fromImages;

export default function ImagesToPdf({ tool }: ToolProps) {
  const [layout, set] = useSettings<PageLayout>(tool.id, { paper: "a4", orientation: "auto", margin: 0, fit: "contain" });
  const sizes = usePageSizes();
  const create = async (entries: Entry[], options: RunOptions): Promise<Blob> => {
    const drawn = await Promise.all(entries.map(({ work }) => toSource(plainOrigin(work))));
    const size = entries.reduce((sum, entry) => sum + entry.work.size, 0);
    return runPdf<Blob>("fromImages", { sources: drawn.map(({ source }) => source), layout, resize: sizes.list(entries, () => 1) },
      { ...options, transfer: drawn.flatMap(({ transfer }) => transfer), size });
  };
  const optionsKey = `${JSON.stringify(layout)}|${sizes.key}`;
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      reorder
      optionsKey={optionsKey}
      stage={({ ready, active, activate }) => (
        <PdfPreview
          newPages
          previewKey={`${optionsKey}|${ready.map(({ work }) => [work.id, work.page, work.svgWidth]).join()}`}
          bytes={ready.reduce((sum, entry) => sum + entry.work.size, 0)}
          make={(options) => create(ready, options)}
          page={ready.indexOf(active!)}
          onPage={(page) => ready[page] && activate(ready[page].work.id)}
        />
      )}
      options={({ ready, active }) => (
        <>
          <Select fullWidth label={t.paper} value={layout.paper} onValueChange={(paper: string) => set({ paper: paper as PaperSize })}
            options={[{ value: "a4", label: t.a4 }, { value: "letter", label: t.letter }, { value: "image", label: t.asImage }]} />
          {layout.paper !== "image" && (
            <>
              <RadioGroup label={t.orientation} value={layout.orientation} onValueChange={(value) => value && set({ orientation: value as PageLayout["orientation"] })}
                options={[{ value: "auto", label: t.auto }, { value: "portrait", label: t.portrait }, { value: "landscape", label: t.landscape }]} />
              <RadioGroup label={t.fit} value={layout.fit} onValueChange={(value) => value && set({ fit: value as PageLayout["fit"] })}
                options={[{ value: "contain", label: t.contain }, { value: "cover", label: t.cover }]} />
            </>
          )}
          <RadioGroup orientation="horizontal" label={t.margin} value={String(layout.margin)} onValueChange={(value) => value && set({ margin: Number(value) })}
            options={[{ value: "0", label: t.none }, { value: "24", label: t.small }, { value: "56", label: t.large }]} />
          <PageSizeFields
            title={T.pageSize.title(active!.work.name)}
            original={picturePage(active!.image!.width, active!.image!.height, layout)}
            value={sizes.get(active!.work.id, 0)}
            onChange={(size) => sizes.set(active!.work.id, 0, size)}
            onAll={(size) => sizes.setAll(ready, () => 1, size)}
          />
        </>
      )}
      all={async (entries, context) => {
        const name = entries.length === 1 ? baseName(entries[0]!.work.name) : t.name;
        return [{ name: `${name}.pdf`, blob: await create(entries, context), kind: "pdf" }];
      }}
    />
  );
}
