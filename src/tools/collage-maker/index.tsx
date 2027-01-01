import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Text } from "uireload/components/text";
import { ChoiceList, SliderField } from "../../components/fields";
import { useFileState, useSettings } from "../../components/hooks";
import { Composed } from "../../components/image/Composed";
import { ComposeTool } from "../../components/image/ComposeTool";
import { arrowStep, isMainPress } from "../../components/pointer";
import { ShapePicker } from "../../components/ShapePicker";
import type { ImageEntry } from "../../components/workspace/entries";
import type { StageContext } from "../../components/workspace/Workspace";
import type { Composition } from "../../engines/image/compose";
import { collage, layoutsFor, MIDDLE, MOST_CELLS, type View } from "../../lib/arrange";
import { scaledSize, type Area } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { ratioOf } from "../../lib/shapes";
import { Pair } from "../../components/layout";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.collage;
/** Far enough to see all of a wide picture in a tall place. */
const FARTHEST = 0.25;
const SIDES = [1080, 2048, 4096].map((side) => ({ value: side, label: `${side} px` }));

export default function CollageMaker({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { shape: "1:1", gap: 2, radius: 0, side: 2048 });
  const [layout, setLayout] = useState(0);
  const views = useFileState<View>(() => MIDDLE);
  const { shape, gap, radius, side } = settings;

  const compose = (entries: readonly ImageEntry[]): Composition => {
    const ratio = ratioOf(shape, entries[0]!.image)!;
    const whole = scaledSize({ width: Math.min(1, ratio), height: Math.min(1, 1 / ratio) }, side);
    const options = layoutsFor(entries.length);
    return collage(entries.map(({ image }) => image), entries.map(views.of), options[Math.min(layout, options.length - 1)]!, whole, gap, radius);
  };

  return (
    <ComposeTool
      tool={tool}
      runLabel={t.run}
      name={t.name}
      hint={t.hint}
      minFiles={2}
      settings={[settings, layout, views.all]}
      blocked={({ ready }) => (ready.length > MOST_CELLS ? t.many(MOST_CELLS) : null)}
      compose={compose}
      draw={(context, composition) => <Cells context={context} composition={composition} viewOf={views.of} onView={(entry, view) => views.set(entry, () => view)} />}
      options={({ ready, active }) => ready.length <= MOST_CELLS && (
        <>
          <Layouts layouts={layoutsFor(ready.length)} value={layout} onChange={setLayout} />
          <SliderField label={t.zoom} min={FARTHEST * 100} max={400} unit="%" value={Math.round(views.of(active).zoom * 100)} onChange={(zoom) => views.set(active, (now) => ({ ...now, zoom: zoom / 100 }))} />
          <ShapePicker value={shape} onChange={(next) => set({ shape: next })} />
          <Pair>
            <SliderField label={t.gap} min={0} max={10} step={0.5} unit="%" value={gap} onChange={(next) => set({ gap: next })} />
            <SliderField label={t.radius} min={0} max={25} unit="%" value={radius} onChange={(next) => set({ radius: next })} />
          </Pair>
          <ChoiceList label={t.side} value={side} options={SIDES} onChange={(next) => set({ side: next })} />
        </>
      )}
    />
  );
}

/** A small drawing of each layout, to press. */
function Layouts({ layouts, value, onChange }: { layouts: readonly Area[][]; value: number; onChange(index: number): void }) {
  const chosen = Math.min(value, layouts.length - 1);
  return (
    <div role="group" aria-label={t.layout}>
      <Text as="span" size="sm" weight="medium" aria-hidden="true">{t.layout}</Text>
      <div className="layouts">
        {layouts.map((cells, i) => (
          <button key={i} type="button" className="layout" aria-pressed={i === chosen} aria-label={t.layoutName(i + 1, layouts.length)} onClick={() => onChange(i)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {cells.map(({ x, y, width, height }, cell) => <rect key={cell} x={x * 24 + 0.75} y={y * 24 + 0.75} width={width * 24 - 1.5} height={height * 24 - 1.5} rx="1" />)}
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}

interface CellsProps {
  context: StageContext<ImageEntry>;
  composition: Composition;
  viewOf(entry: ImageEntry): View;
  onView(entry: ImageEntry, view: View): void;
}

/** The pictures in their places: a drag moves one inside its place, and one that is dropped on another swaps with it. */
function Cells({ context: { ready, active, activate, arrange }, composition, viewOf, onView }: CellsProps) {
  const drag = useRef<{ index: number; x: number; y: number; from: Area } | null>(null);
  const [target, setTarget] = useState<number | null>(null);

  /** The place under the pointer. */
  const cellAt = ({ clientX, clientY }: PointerEvent): number | null => {
    const cell = document.elementsFromPoint(clientX, clientY).find((element) => element instanceof HTMLElement && element.dataset["cell"]);
    return cell ? Number((cell as HTMLElement).dataset["cell"]) : null;
  };
  /** Moves what is seen, by parts of the place. */
  const look = (index: number, from: Area, dx: number, dy: number) => {
    const entry = ready[index]!;
    const x = clamp(from.x + dx * from.width, 0, 1 - from.width) + from.width / 2;
    const y = clamp(from.y + dy * from.height, 0, 1 - from.height) + from.height / 2;
    onView(entry, { ...viewOf(entry), x, y });
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const now = drag.current;
    if (!now) return;
    const over = cellAt(event);
    setTarget(over === now.index ? null : over);
    if (over !== now.index) return;
    const box = event.currentTarget.getBoundingClientRect();
    look(now.index, now.from, (now.x - event.clientX) / box.width, (now.y - event.clientY) / box.height);
  };
  const end = (event: PointerEvent, drop: boolean) => {
    const now = drag.current;
    drag.current = null;
    setTarget(null);
    const to = drop && now ? cellAt(event) : null;
    if (!now || to === null || to === now.index) return;
    const ids = ready.map(({ work }) => work.id);
    [ids[now.index], ids[to]] = [ids[to]!, ids[now.index]!];
    arrange(ids);
  };
  return (
    <Composed entries={ready} composition={composition} onPinch={(factor, { target }) => {
      const cell = target.closest<HTMLElement>("[data-cell]");
      const entry = cell && ready[Number(cell.dataset["cell"])];
      if (!entry) return false;
      const view = viewOf(entry);
      onView(entry, { ...view, zoom: clamp(view.zoom * factor, FARTHEST, 4) });
      return true;
    }} place={({ index, children, ...props }) => {
      const entry = ready[index]!;
      const { from } = composition.items[index]!;
      return (
        <div key={entry.work.id} {...props} role="group" tabIndex={0} aria-label={t.cell(entry.work.name)} data-cell={index}
          data-selected={entry === active || undefined} data-target={index === target || undefined}
          onFocus={() => activate(entry.work.id)}
          onPointerDown={(event) => {
            if (!isMainPress(event)) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { index, x: event.clientX, y: event.clientY, from };
          }}
          onPointerMove={move} onPointerUp={(event) => end(event, true)} onPointerCancel={(event) => end(event, false)}
          onKeyDown={(event: KeyboardEvent) => { const step = arrowStep(event, 0.05); if (step) look(index, from, ...step); }}>
          {children}
        </div>
      );
    }} />
  );
}
