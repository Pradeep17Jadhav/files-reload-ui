import { useState, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { Text } from "uireload/components/text";
import type { MergePart, PageLayout, PageSize, PdfOutput } from "../../engines/pdf/types";
import { keyOf } from "../../lib/keyOf";
import { countTo } from "../../lib/lists";
import { picturePage, PLAIN_LAYOUT } from "../../lib/pageSize";
import { plainOrigin } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolMeta } from "../../tools/registry";
import { runPdf, toSources } from "../../workers/clients";
import type { RunOptions } from "../../workers/pool";
import { ChoiceList, choicesOf } from "../fields";
import { useKept, useSettings } from "../hooks";
import { filesKey, pdfNamed, totalSize, type Entry } from "../workspace/entries";
import { Workspace } from "../workspace/Workspace";
import { PageSizeFields } from "./PageSizeFields";
import { PdfPreview } from "./PdfPreview";
import { usePageSizes, type PageOf } from "./usePageSizes";

const t = TOOL.merge;
type PicturePaper = "match" | PageLayout["paper"];

/** The pages that a file brings along. A picture is one page. */
const pagesIn = ({ work, pdf }: Entry): PageOf[] => countTo(pdf?.pages ?? 1).map((page) => ({ id: work.id, page }));
const sizeIn = ({ pdf, image }: Entry, page: number, layout: PageLayout): PageSize => (pdf ? pdf.sizes[page]! : picturePage(image!.width, image!.height, layout));
const isSame = (a: PageOf, b: PageOf) => a.id === b.id && a.page === b.page;

/** An order that a person made, and the files it was made with. */
interface OwnOrder {
  files: string[];
  pages: PageOf[];
}

/** All pages in the order of the result. New files go to the end, and moving a whole file starts over with the order of the files. */
function pagesInOrder(files: { id: string; pages: number }[], own: OwnOrder | null): { pages: PageOf[]; own: boolean } {
  const all = files.flatMap(({ id, pages }) => countTo(pages).map((page) => ({ id, page })));
  if (!own) return { pages: all, own: false };
  const known = files.map(({ id }) => id).filter((id) => own.files.includes(id));
  if (own.files.filter((id) => known.includes(id)).join() !== known.join()) return { pages: all, own: false };
  return { pages: [...own.pages.filter(({ id }) => known.includes(id)), ...all.filter(({ id }) => !known.includes(id))], own: true };
}

interface Props {
  tool: ToolMeta;
  runLabel: string;
  minFiles?: number;
  /** The name of the result, without its ending. */
  name(entries: Entry[]): string;
  /** More choices, above the others, and what they are set to. */
  options?: ReactNode;
  settings?: unknown;
  /** Why it cannot start yet, in words. */
  blocked?: string | null;
  /** The most bytes that the result may have. */
  target?: number | undefined;
}

/** PDFs and pictures in, one PDF out, with its pages in any order. */
export function JoinTool({ tool, runLabel, minFiles = 1, name, options, settings: more, blocked = null, target }: Props) {
  const [settings, set] = useSettings(tool.id, { paper: "match" as PicturePaper });
  const sizes = usePageSizes();
  /** The page looked at. */
  const [seen, setSeen] = useState<PageOf>({ id: "", page: 0 });
  const [own, setOwn] = useState<OwnOrder | null>(null);
  const allSettings = [settings.paper, sizes.all, own?.pages, more];

  /** The page of a picture: like the pages around it, unless the person wants something else. */
  const layoutFor = (entries: Entry[]): PageLayout => {
    const { paper } = settings;
    const like = paper === "match" ? entries.find((entry) => entry.pdf)?.pdf!.sizes[0] : undefined;
    return { ...PLAIN_LAYOUT, ...(paper === "match" ? { custom: like } : { paper }), solid: target !== undefined };
  };
  const arranged = (entries: Entry[]) => pagesInOrder(entries.map(({ work, pdf }) => ({ id: work.id, pages: pdf?.pages ?? 1 })), own);
  const seenIn = ({ work }: Entry): PageOf => (seen.id === work.id ? seen : { id: work.id, page: 0 });

  const once = useKept<PdfOutput>(({ blob }) => blob.size);
  /** The download is the file that the preview made, if nothing changed since. */
  const join = (entries: Entry[], run: RunOptions) => once(keyOf([allSettings, target, filesKey(entries)]), () => joinNow(entries, run));
  const joinNow = async (entries: Entry[], run: RunOptions): Promise<PdfOutput> => {
    const layout = layoutFor(entries);
    const { sources, transfer } = await toSources(entries.filter(({ image }) => image).map(({ work }) => plainOrigin(work)));
    const parts = entries.map(({ work, image }): MergePart => (image ? { type: "image", source: sources.shift()!, layout } : { type: "pdf", data: work.file }));
    const { pages, own: custom } = arranged(entries);
    const partOf = new Map(entries.map(({ work }, i) => [work.id, i]));
    const order = custom ? pages.map(({ id, page }): [number, number] => [partOf.get(id)!, page]) : null;
    const job = { parts, order, resize: sizes.list(pages) };
    const extra = { ...run, transfer, size: totalSize(entries) };
    return target === undefined ? { blob: await runPdf("merge", job, extra), notes: [] } : runPdf("fit", { ...job, target }, extra);
  };

  return (
    <Workspace
      tool={tool}
      runLabel={runLabel}
      reorder
      minFiles={minFiles}
      settings={allSettings}
      blocked={() => blocked}
      stage={({ ready, active, activate }) => {
        const { pages } = arranged(ready);
        const shown = seenIn(active);
        return (
          <PdfPreview
            newPages
            previewKey={keyOf([allSettings, filesKey(ready)])}
            bytes={totalSize(ready)}
            make={blocked ? null : async (run) => (await join(ready, run)).blob}
            page={Math.max(0, pages.findIndex((page) => isSame(page, shown)))}
            onPage={(at) => {
              const page = pages[at];
              if (!page) return;
              activate(page.id);
              setSeen(page);
            }}
            onOrder={(places) => setOwn({ files: ready.map(({ work }) => work.id), pages: places.map((place) => pages[place]!) })}
          />
        );
      }}
      options={({ ready, active }) => {
        const page = seenIn(active);
        const now = arranged(ready);
        const several = pagesIn(active).length > 1;
        return (
          <>
            {options}
            {now.pages.length > 1 && <Text size="sm" tone="muted">{T.pages.dragHint}</Text>}
            {now.own && <Button size="sm" onClick={() => setOwn(null)}>{T.pages.fileOrder}</Button>}
            {ready.some((entry) => entry.image) && (
              <ChoiceList<PicturePaper> label={t.pictures} value={settings.paper} options={choicesOf<PicturePaper>({ match: t.match, ...T.paper })} onChange={(paper) => set({ paper })} />
            )}
            <PageSizeFields
              title={T.pageSize.title(several ? `${active.work.name}, ${T.pages.page(page.page + 1)}` : active.work.name)}
              original={sizeIn(active, page.page, layoutFor(ready))}
              value={sizes.get(page)}
              onChange={(size) => sizes.set(page, size)}
              onAll={(size) => sizes.setAll(ready.flatMap(pagesIn), size)}
            />
          </>
        );
      }}
      all={async (entries, context) => {
        const { blob, notes } = await join(entries, context);
        return [pdfNamed(name(entries), blob, notes, target === undefined ? undefined : totalSize(entries))];
      }}
    />
  );
}
