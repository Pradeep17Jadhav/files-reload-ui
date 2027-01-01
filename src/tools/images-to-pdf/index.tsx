import { useState } from "react";
import { Text } from "uireload/components/text";
import { ChoiceList, ChoiceRadios, choicesOf } from "../../components/fields";
import { useKept, useSettings } from "../../components/hooks";
import { PageSizeFields } from "../../components/pdf/PageSizeFields";
import { PdfPreview } from "../../components/pdf/PdfPreview";
import { usePageSizes, type PageOf } from "../../components/pdf/usePageSizes";
import { filesKey, joinedName, pdfNamed, totalSize, type ImageEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { keyOf } from "../../lib/keyOf";
import { picturePage, PLAIN_LAYOUT } from "../../lib/pageSize";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { picturesToPdf } from "../../workers/clients";
import type { RunOptions } from "../../workers/pool";
import type { ToolProps } from "../registry";

const t = TOOL.fromImages;
const pageOf = ({ work }: ImageEntry): PageOf => ({ id: work.id, page: 0 });

export default function ImagesToPdf({ tool }: ToolProps) {
  const [saved, set] = useSettings(tool.id, PLAIN_LAYOUT);
  /** Not remembered, since it can cut something off. */
  const [fit, setFit] = useState(PLAIN_LAYOUT.fit);
  const layout = { ...saved, fit };
  const sizes = usePageSizes();
  const settings = [layout, sizes.all];
  const once = useKept<Blob>(({ size }) => size);
  const create = (entries: ImageEntry[], run: RunOptions): Promise<Blob> => once(keyOf([settings, filesKey(entries)]), () =>
    picturesToPdf(entries.map(({ work }) => work), { layout, resize: sizes.list(entries.map(pageOf)) }, run));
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
          <ChoiceList label={t.paper} value={layout.paper} options={choicesOf(T.paper)} onChange={(paper) => set({ paper })} />
          {layout.paper !== "image" && (
            <>
              <ChoiceRadios look="row" label={t.orientation} value={layout.orientation} onChange={(orientation) => set({ orientation })}
                options={[{ value: "auto", label: t.auto }, { value: "portrait", label: t.portrait }, { value: "landscape", label: t.landscape }]} />
              <ChoiceRadios look="row" label={t.fit} value={layout.fit} onChange={setFit} options={[{ value: "contain", label: t.contain }, { value: "cover", label: t.cover }]} />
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
      all={async (entries, run) => [pdfNamed(joinedName(entries, t.name), await create(entries, run))]}
    />
  );
}
