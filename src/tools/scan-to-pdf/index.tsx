import { useEffect, useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import Redo from "uireload/icons/Redo";
import { ChoiceButtons, ChoiceList, ChoiceRadios, choicesOf } from "../../components/fields";
import { useBlobUrl, useFileState, useSettings } from "../../components/hooks";
import { EditPreview } from "../../components/image/Preview";
import { SheetEditor } from "../../components/SheetEditor";
import { joinedName, type ImageEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import type { ImageOutput, Op } from "../../engines/image/types";
import type { PaperLook } from "../../engines/image/paper";
import type { PageLayout } from "../../engines/pdf/types";
import { FULL, quadOf, type Quad } from "../../lib/geometry";
import { keyOf } from "../../lib/keyOf";
import { isAbort } from "../../lib/errors";
import { makeWorkFile, plainOrigin } from "../../lib/workFiles";
import { T } from "../../text/en";
import { findSheet, runImage, runPdf, toSources, type ImageRequest } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.scan;

interface Sheet {
  /** `null` until they were looked for. */
  corners: Quad | null;
  /** Found by itself, or else the whole picture, which a person has to look at. */
  found: boolean;
  /** Clockwise quarter turns. */
  quarters: number;
}
const WHOLE = quadOf(FULL);
/** Corners to start with when none were found, a little inside so that they can be seen and grabbed. */
const INSIDE = quadOf({ x: 0.05, y: 0.05, width: 0.9, height: 0.9 });
const DEFAULTS: { look: PaperLook; paper: PageLayout["paper"] } = { look: "color", paper: "a4" };

export default function ScanToPdf({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const sheets = useFileState<Sheet>(() => ({ corners: null, found: false, quarters: 0 }));
  const [view, setView] = useState<"corners" | "page">("corners");
  const { look, paper } = settings;

  const request = (entry: ImageEntry): ImageRequest => {
    const { corners, quarters } = sheets.of(entry);
    const ops: Op[] = [
      { type: "straighten", corners: corners ?? WHOLE },
      { type: "paper", look },
      ...(quarters ? [{ type: "rotate", quarters, angle: 0, flipX: false, flipY: false } as const] : []),
    ];
    // Black on white is smaller and sharper without the losses of JPG.
    const output: ImageOutput = { format: look === "ink" ? "png" : "jpg", quality: 85, background: "#ffffff", removeMetadata: true };
    return { origin: entry.work.origin ?? plainOrigin(entry.work), ops, output };
  };

  return (
    <Workspace<ImageEntry>
      tool={tool}
      runLabel={t.run}
      reorder
      settings={[settings, sheets.all]}
      blocked={({ ready }) => (ready.every((entry) => sheets.of(entry).corners) ? null : t.looking)}
      stage={({ ready, active }) => {
        const { corners } = sheets.of(active);
        return (
          <>
            {ready.map((entry) => !sheets.of(entry).corners && (
              <SheetFinder key={entry.work.id} entry={entry} onFound={(found) => sheets.set(entry, (now) => ({ ...now, corners: found ?? INSIDE, found: found !== null }))} />
            ))}
            {view === "page"
              ? <EditPreview key={active.work.id} entry={active} request={request(active)} requestKey={keyOf([sheets.of(active), look])} />
              : <SheetStage key={active.work.id} entry={active} corners={corners ?? WHOLE} onChange={(next) => sheets.set(active, (now) => ({ ...now, corners: next }))} />}
          </>
        );
      }}
      options={({ active }) => {
        const { corners, found } = sheets.of(active);
        return (
          <>
            <ChoiceButtons label={t.view} value={view} onChange={setView} options={[{ value: "corners", label: t.cornersView }, { value: "page", label: t.pageView }]} />
            {corners && !found ? <Alert size="sm" tone="warning">{t.notFound}</Alert> : <Text size="sm" tone="muted">{t.hint}</Text>}
            <Stack direction="row" spacing={1} wrap>
              <Button size="sm" onClick={() => sheets.set(active, (now) => ({ ...now, corners: WHOLE, found: true }))}>{t.whole}</Button>
              <Button size="sm" startIcon={<Redo />} onClick={() => { sheets.set(active, (now) => ({ ...now, quarters: (now.quarters + 1) % 4 })); setView("page"); }}>{T.pages.right}</Button>
            </Stack>
            <ChoiceRadios label={t.look} value={look} onChange={(next) => { set({ look: next }); setView("page"); }} options={choicesOf(t.looks)} />
            <ChoiceList label={T.tool.fromImages.paper} value={paper} onChange={(next) => set({ paper: next })}
              options={[{ value: "a4", label: T.paper.a4 }, { value: "letter", label: T.paper.letter }, { value: "image", label: t.asScanned }]} />
          </>
        );
      }}
      all={async (entries, { signal, onProgress }) => {
        const pages = [];
        for (const [i, entry] of entries.entries()) {
          const job = request(entry);
          const { blob } = await runImage(job, { signal });
          pages.push(plainOrigin(makeWorkFile("", blob, job.output.format)));
          onProgress(((i + 1) / entries.length) * 0.8);
        }
        const { sources, transfer } = await toSources(pages);
        const layout: PageLayout = { paper, orientation: "auto", margin: 0, fit: "contain" };
        const file = await runPdf("fromImages", { sources, layout, resize: [] }, { signal, transfer, size: 0, onProgress: (value) => onProgress(0.8 + value * 0.2) });
        return [{ name: `${joinedName(entries, t.name)}${entries.length === 1 ? "-scan" : ""}.pdf`, blob: file, kind: "pdf" }];
      }}
    />
  );
}

/** Looks for the paper in one photo. It shows nothing. */
function SheetFinder({ entry, onFound }: { entry: ImageEntry; onFound(corners: Quad | null): void }) {
  const { work } = entry;
  useEffect(() => {
    const controller = new AbortController();
    findSheet(work, { signal: controller.signal }).then(onFound, (error: unknown) => { if (!isAbort(error)) onFound(null); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.file, work.page]);
  return null;
}

function SheetStage({ entry: { image }, corners, onChange }: { entry: ImageEntry; corners: Quad; onChange(corners: Quad): void }) {
  return (
    <figure className="preview">
      <SheetEditor src={useBlobUrl(image.preview)} imageRatio={image.width / image.height} corners={corners} onChange={onChange} />
    </figure>
  );
}
