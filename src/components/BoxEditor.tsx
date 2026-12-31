import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { dragCorner, moveArea, scaleArea, type Area, type Corner, type Size } from "../lib/geometry";
import { clamp } from "../lib/numbers";
import { T } from "../text/en";
import { areaByKey, areaStyle, Corners, PictureFrame, useFramePoint } from "./PictureFrame";
import { isMainPress } from "./pointer";
import type { ZoomBoxProps } from "./Zoom";

export interface Box extends Area {
  id: number;
}

let next = 1;
export const newBoxId = (): number => next++;

/** Only the places, without what the page needs to tell boxes apart. */
export const areasOf = <B extends Box>(boxes: readonly B[]): Omit<B, "id">[] => boxes.map(({ id: _, ...area }) => area);

export interface BoxEditorProps {
  src: string | undefined;
  /** The picture at 100%, in pixels of the page. */
  size: Size;
  boxes: readonly Box[];
  onChange(boxes: Box[]): void;
  selected: number | null;
  onSelect(id: number | null): void;
  /** Dragging over an empty place makes a new box. */
  draw?: boolean;
  /** A click or a tap on an empty place, from 0 to 1. */
  onTap?: ((x: number, y: number) => void) | undefined;
  /** Width by height that boxes keep, in pixels. */
  ratio?: number | null;
  /** How the boxes look. */
  look: "cover" | "outline" | "round" | "picture" | "text";
  /** What a box shows. */
  children?: (box: Box) => ReactNode;
}

interface Drag {
  id: number;
  corner: Corner | undefined;
  /** A box that is being drawn, and is not there before the pointer has moved. */
  fresh: boolean;
  moved: boolean;
  x: number;
  y: number;
  /** Where it began on the screen. */
  clientX: number;
  clientY: number;
  area: Area;
}

/** Less than this, in pixels of the screen, is a click. */
const STILL = 4;

/** Boxes on a picture, to draw, move, resize and delete. */
export function BoxEditor({ src, size, boxes, onChange, selected, onSelect, draw = false, onTap, ratio = null, look, children }: BoxEditorProps) {
  const { frameRef, pointAt } = useFramePoint();
  const drag = useRef<Drag | null>(null);
  const relative = ratio ? ratio / (size.width / size.height) : null;
  const put = (id: number, area: Area) => onChange(boxes.map((box) => (box.id === id ? { ...box, ...area } : box)));
  const at = (event: PointerEvent) => {
    const { x, y } = pointAt(event);
    return { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
  };

  const down = (event: PointerEvent<HTMLElement>) => {
    if (!isMainPress(event)) return;
    const target = event.target as HTMLElement;
    const id = Number(target.closest<HTMLElement>("[data-box]")?.dataset["box"]);
    const box = boxes.find((candidate) => candidate.id === id);
    const point = at(event);
    const { clientX, clientY } = event;
    onSelect(box?.id ?? null);
    drag.current = box
      ? { id: box.id, corner: target.dataset["corner"] as Corner | undefined, fresh: false, moved: false, clientX, clientY, ...point, area: box }
      : { id: newBoxId(), corner: "se", fresh: true, moved: false, clientX, clientY, ...point, area: { ...point, width: 0, height: 0 } };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    const now = drag.current;
    if (!now) return;
    const { x, y } = at(event);
    if (!now.moved && Math.hypot(event.clientX - now.clientX, event.clientY - now.clientY) < STILL) return;
    const first = !now.moved;
    now.moved = true;
    if (now.fresh) {
      if (!draw) return;
      const corner = `${y < now.y ? "n" : "s"}${x < now.x ? "w" : "e"}` as const;
      const area = dragCorner(now.area, corner, x, y, relative);
      if (first) {
        onChange([...boxes, { ...area, id: now.id }]);
        onSelect(now.id);
      } else put(now.id, area);
    } else put(now.id, now.corner ? dragCorner(now.area, now.corner, x, y, relative) : moveArea(now.area, x - now.x, y - now.y));
  };
  const up = () => {
    const now = drag.current;
    drag.current = null;
    if (now?.fresh && !now.moved) onTap?.(now.x, now.y);
  };
  const key = (event: KeyboardEvent, box: Box) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onChange(boxes.filter(({ id }) => id !== box.id));
      onSelect(null);
      return;
    }
    const area = areaByKey(event, box, relative);
    if (area) put(box.id, area);
  };

  /** Signatures and words get larger themselves. Around them, the page does. */
  const pinch: ZoomBoxProps["onPinch"] = (factor, { target }) => {
    const box = look === "picture" || look === "text" ? boxes.find(({ id }) => id === Number(target.closest<HTMLElement>("[data-box]")?.dataset["box"])) : undefined;
    if (box) put(box.id, scaleArea(box, factor));
    return !!box;
  };

  return (
    <PictureFrame src={src} size={size} frameRef={frameRef} onPinch={pinch} className="boxes" data-draw={draw || undefined} data-tap={!!onTap || undefined}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}>
      {boxes.map((box, i) => (
        <div key={box.id} className="box" data-box={box.id} data-look={look} data-selected={box.id === selected || undefined}
          role="group" tabIndex={0} aria-label={T.boxes.box(i + 1)} style={areaStyle(box)}
          onFocus={() => onSelect(box.id)} onKeyDown={(event) => key(event, box)}>
          {children?.(box)}
          {box.id === selected && <Corners />}
        </div>
      ))}
    </PictureFrame>
  );
}
