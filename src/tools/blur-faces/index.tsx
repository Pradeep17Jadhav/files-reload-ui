import { useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { BoxButtons } from "../../components/BoxButtons";
import { areasOf, BoxEditor, newBoxId, type Box } from "../../components/BoxEditor";
import { ChoiceRadios, ColorField, SliderField } from "../../components/fields";
import { useFileState, useRestart, useSettings } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { useEdited } from "../../components/image/Preview";
import type { ImageEntry } from "../../components/workspace/entries";
import type { Op } from "../../engines/image/types";
import { isAbort } from "../../lib/errors";
import type { Area } from "../../lib/geometry";
import { keyOf } from "../../lib/keyOf";
import { sum } from "../../lib/numbers";
import { plainOrigin } from "../../lib/workFiles";
import { T } from "../../text/en";
import { findFaces } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.blur;
type Look = "blur" | "pixels" | "color";

/** Whether the middle of a face lies in a box. */
const holds = (box: Area, face: Area) => {
  const [x, y] = [face.x + face.width / 2, face.y + face.height / 2];
  return x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height;
};

export default function BlurFaces({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { look: "blur" as Look, strength: 60, color: "#000000", round: true });
  const boxes = useFileState<Box[]>(() => []);
  const [selected, setSelected] = useState<number | null>(null);
  const [search, setSearch] = useState<"busy" | "failed" | { found: number } | null>(null);
  const restart = useRestart();
  const opsFor = (entry: ImageEntry): Op[] => (boxes.of(entry).length ? [{ type: "blur", areas: areasOf(boxes.of(entry)), ...settings }] : []);

  const find = async (entries: ImageEntry[]) => {
    const signal = restart();
    setSearch("busy");
    try {
      const counts = await Promise.all(entries.map(async (entry) => {
        const faces = await findFaces(entry.work, { signal });
        // Faces that have a box from before keep it.
        boxes.set(entry, (now) => [...now, ...faces.filter((face) => !now.some((box) => holds(box, face))).map((face) => ({ ...face, id: newBoxId() }))]);
        return faces.length;
      }));
      setSearch({ found: sum(counts) });
    } catch (error) {
      if (!isAbort(error)) setSearch("failed");
    }
  };

  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="blurred"
      preview="edit"
      ops={opsFor}
      settings={[settings, boxes.all]}
      blocked={({ ready }) => (ready.some((entry) => boxes.of(entry).length) ? null : t.none)}
      stage={({ active }) => (
        <BlurStage entry={active} ops={opsFor(active)} round={settings.round} boxes={boxes.of(active)} onBoxes={(next) => boxes.set(active, next)} selected={selected} onSelect={setSelected} />
      )}
      options={({ ready, active }) => (
        <>
          <Button fullWidth variant="outline" tone="primary" loading={search === "busy"} onClick={() => void find(ready)}>{t.find}</Button>
          {search === "failed" && <Alert size="sm" tone="danger">{T.errors.internal}</Alert>}
          {search && typeof search === "object" && <Alert size="sm" tone={search.found ? "success" : "warning"}>{search.found ? t.found(search.found) : t.notFound}</Alert>}
          <Text size="sm" tone="muted">{t.hint}</Text>
          <BoxButtons boxes={boxes.of(active)} selected={selected} onBoxes={(next) => boxes.set(active, next)} onSelect={setSelected}
            onAdd={() => {
              const id = newBoxId();
              boxes.set(active, (now) => [...now, { id, x: 0.35, y: 0.35, width: 0.3, height: 0.3 }]);
              setSelected(id);
            }} />
          <ChoiceRadios look="row" label={t.look} value={settings.look} onChange={(look) => set({ look })}
            options={[{ value: "blur", label: t.blur }, { value: "pixels", label: t.pixels }, { value: "color", label: t.color }]} />
          {settings.look === "color"
            ? <ColorField value={settings.color} onChange={(color) => set({ color })} />
            : <SliderField label={t.strength} min={1} max={100} value={settings.strength} onChange={(strength) => set({ strength })} />}
          <Switch label={t.round} checked={settings.round} onCheckedChange={(round) => set({ round })} />
        </>
      )}
    />
  );
}

interface StageProps {
  entry: ImageEntry;
  ops: Op[];
  round: boolean;
  boxes: Box[];
  onBoxes(boxes: Box[]): void;
  selected: number | null;
  onSelect(id: number | null): void;
}

/** The picture with its hidden parts, and the boxes over them. */
function BlurStage({ entry, ops, round, boxes, onBoxes, selected, onSelect }: StageProps) {
  const { work, image } = entry;
  const output = { format: "png", quality: 90, background: null, removeMetadata: true } as const;
  const { src } = useEdited({ entry, request: { origin: work.origin ?? plainOrigin(work), ops, output }, requestKey: keyOf(ops) });
  return (
    <figure className="preview">
      <BoxEditor draw look={round ? "round" : "outline"} src={src} imageRatio={image.width / image.height} boxes={boxes} onChange={onBoxes} selected={selected} onSelect={onSelect} />
    </figure>
  );
}
