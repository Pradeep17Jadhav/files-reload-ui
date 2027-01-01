import { useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { BoxButtons } from "../../components/BoxButtons";
import { newBoxId } from "../../components/BoxEditor";
import { ChoiceButtons, ChoiceRadios, ColorField, SliderField } from "../../components/fields";
import { useFileState, useSettings } from "../../components/hooks";
import { EditedBoxes } from "../../components/image/EditedBoxes";
import { EditedBrush } from "../../components/image/EditedBrush";
import { ImageTool } from "../../components/image/ImageTool";
import { Task } from "../../components/Task";
import { UndoButtons } from "../../components/UndoButtons";
import { useBoxes } from "../../components/useBoxes";
import type { ImageEntry } from "../../components/workspace/entries";
import type { Hiding } from "../../engines/image/hide";
import type { Line } from "../../engines/image/stroke";
import type { Op } from "../../engines/image/types";
import type { Area } from "../../lib/geometry";
import { sum } from "../../lib/numbers";
import { pictureKey } from "../../lib/workFiles";
import { Pair } from "../../components/layout";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { findFaces } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.blur;

interface Settings extends Omit<Hiding, "areas" | "lines"> {
  /** Looks for faces as soon as a picture comes. */
  auto: boolean;
  brush: number;
}
const DEFAULTS: Settings = { look: "blur", strength: 60, color: "#000000", round: true, soft: 20, opacity: 100, auto: true, brush: 8 };

/** How the search for faces went on one picture. `new` and `asked` still wait for it. */
type Search = "new" | "asked" | "failed" | { count: number };

/** Whether the middle of a face lies in a box. */
const holds = (box: Area, face: Area) => {
  const [x, y] = [face.x + face.width / 2, face.y + face.height / 2];
  return x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height;
};

export default function BlurFaces({ tool }: ToolProps) {
  const [{ auto, brush, ...hiding }, set] = useSettings(tool.id, DEFAULTS);
  const [way, setWay] = useState<"boxes" | "brush">("boxes");
  const boxes = useBoxes();
  const lines = useFileState<Line[]>(() => []);
  const searches = useFileState<Search>(() => "new");
  const opsFor = (entry: ImageEntry): Op[] =>
    (boxes.of(entry).length || lines.of(entry).length ? [{ type: "blur", areas: boxes.areas(entry), lines: lines.of(entry), ...hiding }] : []);
  const looks = (entry: ImageEntry) => searches.of(entry) === "asked" || (auto && searches.of(entry) === "new");

  const search = (entry: ImageEntry) => (
    <Task key={pictureKey(entry.work)} run={(run) => findFaces(entry.work, run)}
      onAnswer={(answer) => {
        if ("error" in answer) return searches.set(entry, () => "failed");
        const faces = answer.value;
        // Faces that have a box from before keep it.
        boxes.set(entry, (now) => [...now, ...faces.filter((face) => !now.some((box) => holds(box, face))).map((face) => ({ ...face, id: newBoxId() }))]);
        searches.set(entry, () => ({ count: faces.length }));
      }} />
  );

  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="blurred"
      preview="edit"
      ops={opsFor}
      settings={[hiding, boxes.all, lines.all]}
      background={({ ready }) => ready.map((entry) => looks(entry) && search(entry))}
      blocked={({ ready }) => (ready.some(looks) ? t.looking : ready.some((entry) => opsFor(entry).length) ? null : t.none)}
      stage={({ active }) => (way === "brush"
        ? <EditedBrush entry={active} ops={opsFor(active)} size={brush} onLine={(line) => lines.set(active, (now) => [...now, line])} />
        : <EditedBoxes draw look={hiding.round ? "round" : "outline"} entry={active} ops={opsFor(active)} {...boxes.editing(active)} />)}
      options={({ ready, active }) => (
        <>
          <Button fullWidth variant="outline" tone="primary" loading={ready.some(looks)} onClick={() => { for (const entry of ready) searches.set(entry, () => "asked"); }}>{t.find}</Button>
          <Found searches={ready.map((entry) => searches.of(entry))} />
          <Switch label={t.auto} checked={auto} onCheckedChange={(next) => set({ auto: next })} />
          <ChoiceButtons label={t.way} value={way} onChange={setWay} options={[{ value: "boxes", label: t.boxes }, { value: "brush", label: t.brush }]} />
          {way === "brush" ? (
            <>
              <Text size="sm" tone="muted">{t.brushHint}</Text>
              <SliderField label={T.brush.size} min={1} max={25} unit="%" value={brush} onChange={(next) => set({ brush: next })} />
              <UndoButtons items={lines.of(active)} onItems={(next) => lines.set(active, () => next)} clearLabel={T.brush.undoAll} />
            </>
          ) : (
            <>
              <Text size="sm" tone="muted">{t.hint}</Text>
              <BoxButtons {...boxes.editing(active)} onAdd={() => boxes.add(active, { x: 0.35, y: 0.35, width: 0.3, height: 0.3 })} />
              <Switch label={t.round} checked={hiding.round} onCheckedChange={(round) => set({ round })} />
            </>
          )}
          <ChoiceRadios look="row" label={t.look} value={hiding.look} onChange={(look) => set({ look })}
            options={[{ value: "blur", label: t.blur }, { value: "pixels", label: t.pixels }, { value: "color", label: t.color }]} />
          {hiding.look === "color"
            ? <ColorField value={hiding.color} onChange={(color) => set({ color })} />
            : <SliderField label={t.strength} min={1} max={100} value={hiding.strength} onChange={(strength) => set({ strength })} />}
          <Pair>
            <SliderField label={t.soft} min={0} max={100} value={hiding.soft} onChange={(soft) => set({ soft })} />
            <SliderField label={t.opacity} min={10} max={100} unit="%" value={hiding.opacity} onChange={(opacity) => set({ opacity })}
              {...(hiding.opacity < 100 ? { helperText: t.opacityHelp } : {})} />
          </Pair>
        </>
      )}
    />
  );
}

/** What came out of the search on all pictures. */
function Found({ searches }: { searches: readonly Search[] }) {
  if (searches.includes("failed")) return <Alert size="sm" tone="danger">{T.errors.internal}</Alert>;
  const done = searches.filter((search) => typeof search === "object");
  if (!done.length || done.length < searches.length) return null;
  const count = sum(done.map((search) => search.count));
  return <Alert size="sm" tone={count ? "success" : "warning"}>{count ? t.found(count) : t.notFound}</Alert>;
}
