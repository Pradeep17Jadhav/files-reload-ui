import { Text } from "uireload/components/text";
import { ChoiceList, ChoiceRadios } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { PageSizeFields } from "../../components/pdf/PageSizeFields";
import { PdfPreview } from "../../components/pdf/PdfPreview";
import { usePageSizes, type PageOf } from "../../components/pdf/usePageSizes";
import { filesKey, joinedName, totalSize, type ImageEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import type { PageLayout } from "../../engines/pdf/types";
import { keyOf } from "../../lib/keyOf";
import { picturePage } from "../../lib/pageSize";
import { plainOrigin } from "../../lib/workFiles";
import { T } from "../../text/en";
import { runPdf, toSources } from "../../workers/clients";
import type { RunOptions } from "../../workers/pool";
import type { ToolProps } from "../registry";

const t = T.tool.fromImages;
const DEFAULTS: PageLayout = { paper: "a4", orientation: "auto", margin: 0, fit: "contain" };
const pageOf = ({ work }: ImageEntry): PageOf => ({ id: work.id, page: 0 });

export default function ImagesToPdf({ tool }: ToolProps) {
  const [layout, set] = useSettings(tool.id, DEFAULTS);
  const sizes = usePageSizes();
  const settings = [layout, sizes.all];
  const create = async (entries: ImageEntry[], run: RunOptions): Promise<Blob> => {
    const { sources, transfer } = await toSources(entries.map(({ work }) => plainOrigin(work)));
    return runPdf("fromImages", { sources, layout, resize: sizes.list(entries.map(pageOf)) }, { ...run, transfer, size: totalSize(entries) });
  };
  return (
    <Workspace<ImageEntry>
      tool={tool}
      runLabel={t.run}
      reorder
      settings={settings}
      stage={({ ready, active, activate, arrange }) => (
        <PdfPreview
          newPages
          previewKey={keyOf([settings, filesKey(ready)])}
          bytes={totalSize(ready)}
          make={(run) => create(ready, run)}
          page={ready.indexOf(active)}
          onPage={(page) => ready[page] && activate(ready[page].work.id)}
          onOrder={(places) => arrange(places.map((place) => ready[place]!.work.id))}
        />
      )}
      options={({ ready, active }) => (
        <>
          {ready.length > 1 && <Text size="sm" tone="muted">{T.pages.dragHint}</Text>}
          <ChoiceList label={t.paper} value={layout.paper} onChange={(paper) => set({ paper })}
            options={[{ value: "a4", label: T.paper.a4 }, { value: "letter", label: T.paper.letter }, { value: "image", label: T.paper.image }]} />
          {layout.paper !== "image" && (
            <>
              <ChoiceRadios label={t.orientation} value={layout.orientation} onChange={(orientation) => set({ orientation })}
                options={[{ value: "auto", label: t.auto }, { value: "portrait", label: t.portrait }, { value: "landscape", label: t.landscape }]} />
              <ChoiceRadios label={t.fit} value={layout.fit} onChange={(fit) => set({ fit })} options={[{ value: "contain", label: t.contain }, { value: "cover", label: t.cover }]} />
            </>
          )}
          <ChoiceRadios look="row" label={t.margin} value={layout.margin} onChange={(margin) => set({ margin })}
            options={[{ value: 0, label: t.none }, { value: 24, label: t.small }, { value: 56, label: t.large }]} />
          <PageSizeFields
            title={T.pageSize.title(active.work.name)}
            original={picturePage(active.image.width, active.image.height, layout)}
            value={sizes.get(pageOf(active))}
            onChange={(size) => sizes.set(pageOf(active), size)}
            onAll={(size) => sizes.setAll(ready.map(pageOf), size)}
          />
        </>
      )}
      all={async (entries, run) => [{ name: `${joinedName(entries, t.name)}.pdf`, blob: await create(entries, run), kind: "pdf" }]}
    />
  );
}
