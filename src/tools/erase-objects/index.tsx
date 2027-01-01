import { useState } from "react";
import { Text } from "uireload/components/text";
import { SliderField } from "../../components/fields";
import { useFileState } from "../../components/hooks";
import { EditedBrush } from "../../components/image/EditedBrush";
import { ImageTool } from "../../components/image/ImageTool";
import { UndoButtons } from "../../components/UndoButtons";
import type { ImageEntry } from "../../components/workspace/entries";
import type { Line } from "../../engines/image/stroke";
import type { Op } from "../../engines/image/types";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.erase;

export default function EraseObjects({ tool }: ToolProps) {
  const lines = useFileState<Line[]>(() => []);
  const [size, setSize] = useState(5);
  const ops = (entry: ImageEntry): Op[] => lines.of(entry).map((line) => ({ type: "erase", line }));
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="erased"
      preview="edit"
      ops={ops}
      settings={lines.all}
      blocked={({ ready }) => (ready.some((entry) => lines.of(entry).length) ? null : t.none)}
      stage={({ active }) => <EditedBrush entry={active} ops={ops(active)} size={size} onLine={(line) => lines.set(active, (now) => [...now, line])} />}
      options={({ active }) => (
        <>
          <Text size="sm" tone="muted">{t.hint}</Text>
          <SliderField label={T.brush.size} min={1} max={25} unit="%" value={size} onChange={setSize} />
          <UndoButtons items={lines.of(active)} onItems={(next) => lines.set(active, () => next)} clearLabel={T.brush.undoAll} />
        </>
      )}
    />
  );
}
