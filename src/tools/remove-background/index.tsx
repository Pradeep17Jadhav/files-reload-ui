import { useEffect, useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { EmptyState } from "uireload/components/empty-state";
import { Spinner } from "uireload/components/spinner";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { ChoiceButtons, SliderField } from "../../components/fields";
import { useBlobUrl, useFileState } from "../../components/hooks";
import { CutoutEditor } from "../../components/image/CutoutEditor";
import { ImageTool } from "../../components/image/ImageTool";
import { useEdited } from "../../components/image/Preview";
import type { ImageEntry } from "../../components/workspace/entries";
import type { Stroke } from "../../engines/image/stroke";
import type { Op } from "../../engines/image/types";
import { isAbort } from "../../lib/errors";
import { keyOf } from "../../lib/keyOf";
import { plainOrigin } from "../../lib/workFiles";
import { T } from "../../text/en";
import { findCutout } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.cutout;

interface Cutout {
  mask: Blob | null;
  state: "busy" | "done" | "failed";
  strokes: Stroke[];
}

export default function RemoveBackground({ tool }: ToolProps) {
  const cutouts = useFileState<Cutout>(() => ({ mask: null, state: "busy", strokes: [] }));
  const [brush, setBrush] = useState<{ keep: boolean; size: number }>({ keep: false, size: 6 });
  const opsFor = (entry: ImageEntry): Op[] => {
    const { mask, strokes } = cutouts.of(entry);
    return [{ type: "cutout", mask, strokes }];
  };
  const setStrokes = (entry: ImageEntry, change: (strokes: Stroke[]) => Stroke[]) => cutouts.set(entry, (now) => ({ ...now, strokes: change(now.strokes) }));
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="cutout"
      preview="edit"
      makesClear
      settings={cutouts.all}
      ops={opsFor}
      blocked={({ ready }) => (ready.some((entry) => cutouts.of(entry).state === "busy") ? t.looking : null)}
      stage={({ ready, active }) => (
        <>
          {ready.map((entry) => cutouts.of(entry).state === "busy" && (
            <Finder key={entry.work.id} entry={entry} onFound={(mask) => cutouts.set(entry, (now) => ({ ...now, mask, state: mask ? "done" : "failed" }))} />
          ))}
          {cutouts.of(active).state === "busy"
            ? <EmptyState className="stage-empty" media={<Spinner />} title={t.looking} description={t.first} />
            : <Stage key={active.work.id} entry={active} ops={opsFor(active)} keep={brush.keep} size={brush.size / 100} onStroke={(stroke) => setStrokes(active, (all) => [...all, stroke])} />}
        </>
      )}
      options={({ active }) => {
        const { state, strokes } = cutouts.of(active);
        return (
          <>
            {state === "failed" && <Alert size="sm" tone="warning">{t.failed}</Alert>}
            <Text size="sm" tone="muted">{t.hint}</Text>
            <ChoiceButtons label={t.brush} value={brush.keep ? "keep" : "erase"} onChange={(kind) => setBrush((now) => ({ ...now, keep: kind === "keep" }))}
              options={[{ value: "erase", label: t.erase }, { value: "keep", label: t.keep }]} />
            <SliderField label={t.size} min={1} max={25} unit="%" value={brush.size} onChange={(size) => setBrush((now) => ({ ...now, size }))} />
            <Stack direction="row" spacing={1}>
              <Button size="sm" disabled={!strokes.length} onClick={() => setStrokes(active, (all) => all.slice(0, -1))}>{T.tool.sign.undo}</Button>
              <Button size="sm" disabled={!strokes.length} onClick={() => setStrokes(active, () => [])}>{t.undoAll}</Button>
            </Stack>
          </>
        );
      }}
    />
  );
}

/** Looks for what stands out in one picture. It shows nothing. */
function Finder({ entry: { work }, onFound }: { entry: ImageEntry; onFound(mask: Blob | null): void }) {
  useEffect(() => {
    const controller = new AbortController();
    findCutout(work, { signal: controller.signal }).then(onFound, (error: unknown) => { if (!isAbort(error)) onFound(null); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.file, work.page]);
  return null;
}

interface StageProps {
  entry: ImageEntry;
  ops: Op[];
  keep: boolean;
  size: number;
  onStroke(stroke: Stroke): void;
}

function Stage({ entry, ops, ...editor }: StageProps) {
  const { work, image } = entry;
  const request = { origin: work.origin ?? plainOrigin(work), ops, output: { format: "png", quality: 100, background: null, removeMetadata: true } as const };
  const { src, busy } = useEdited({ entry, request, requestKey: keyOf(ops) });
  return (
    <figure className="preview" aria-busy={busy}>
      <CutoutEditor src={src} original={useBlobUrl(image.preview)} ratio={image.width / image.height} {...editor} />
      {busy && <Spinner className="preview-spinner" size="sm" />}
    </figure>
  );
}
