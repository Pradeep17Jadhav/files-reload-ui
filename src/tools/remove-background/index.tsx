import { useState } from "react";
import { Alert } from "uireload/components/alert";
import { Text } from "uireload/components/text";
import { ChoiceButtons, SliderField } from "../../components/fields";
import { useFileState } from "../../components/hooks";
import { EditedBrush } from "../../components/image/EditedBrush";
import { ImageTool } from "../../components/image/ImageTool";
import { StageNote } from "../../components/Stage";
import { Task } from "../../components/Task";
import { UndoButtons } from "../../components/UndoButtons";
import type { ImageEntry } from "../../components/workspace/entries";
import type { Stroke } from "../../engines/image/stroke";
import type { Op } from "../../engines/image/types";
import { pictureKey } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { findCutout } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.cutout;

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
  const isBusy = (entry: ImageEntry) => cutouts.of(entry).state === "busy";
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="cutout"
      preview="edit"
      makesClear
      settings={cutouts.all}
      ops={opsFor}
      blocked={({ ready }) => (ready.some(isBusy) ? t.looking : null)}
      background={({ ready }) => ready.map((entry) => isBusy(entry) && (
        <Task key={pictureKey(entry.work)} run={(run) => findCutout(entry.work, run)}
          onAnswer={(answer) => cutouts.set(entry, (now) => ({ ...now, ...("value" in answer ? { mask: answer.value, state: "done" } : { state: "failed" }) }))} />
      ))}
      stage={({ active }) => (isBusy(active)
        ? <StageNote busy title={t.looking} description={t.first} />
        : <EditedBrush entry={active} ops={opsFor(active)} size={brush.size} back={brush.keep}
            onLine={(line) => cutouts.set(active, (now) => ({ ...now, strokes: [...now.strokes, { ...line, keep: brush.keep }] }))} />)}
      options={({ active }) => {
        const { state, strokes } = cutouts.of(active);
        return (
          <>
            {state === "failed" && <Alert size="sm" tone="warning">{t.failed}</Alert>}
            <Text size="sm" tone="muted">{t.hint}</Text>
            <ChoiceButtons label={t.brush} value={brush.keep ? "keep" : "erase"} onChange={(kind) => setBrush((now) => ({ ...now, keep: kind === "keep" }))}
              options={[{ value: "erase", label: t.erase }, { value: "keep", label: t.keep }]} />
            <SliderField label={T.brush.size} min={1} max={25} unit="%" value={brush.size} onChange={(size) => setBrush((now) => ({ ...now, size }))} />
            <UndoButtons items={strokes} onItems={(next) => cutouts.set(active, (now) => ({ ...now, strokes: next }))} clearLabel={T.brush.undoAll} />
          </>
        );
      }}
    />
  );
}
