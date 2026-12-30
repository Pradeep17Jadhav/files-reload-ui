import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { T } from "../text/en";

/** An area as parts of the whole, from 0 to 1. */
export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}
export const FULL: Area = { x: 0, y: 0, width: 1, height: 1 };

const limit = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const MIN = 0.01;

/** The largest area of a shape around the middle of another area. `ratio` is width by height, in pixels. */
export function fitRatio(area: Area, ratio: number, imageRatio: number): Area {
  const relative = ratio / imageRatio;
  let { width, height } = area;
  if (width / height > relative) width = height * relative;
  else height = width / relative;
  return { x: area.x + (area.width - width) / 2, y: area.y + (area.height - height) / 2, width, height };
}

/** Moves one corner while the opposite one stays. */
export function dragCorner(area: Area, corner: string, x: number, y: number, relative: number | null): Area {
  const west = corner.includes("w");
  const north = corner.includes("n");
  const fixedX = west ? area.x + area.width : area.x;
  const fixedY = north ? area.y + area.height : area.y;
  const roomX = west ? fixedX : 1 - fixedX;
  const roomY = north ? fixedY : 1 - fixedY;
  let width = limit(west ? fixedX - x : x - fixedX, MIN, roomX);
  let height = limit(north ? fixedY - y : y - fixedY, MIN, roomY);
  if (relative) {
    width = Math.min(Math.max(width, height * relative), roomX, roomY * relative);
    height = width / relative;
  }
  return { x: west ? fixedX - width : fixedX, y: north ? fixedY - height : fixedY, width, height };
}

interface CropperProps {
  src: string | undefined;
  /** Width by height of the picture. */
  imageRatio: number;
  area: Area;
  onChange(area: Area): void;
  /** Width by height to keep, in pixels, or `null` for any shape. */
  ratio?: number | null;
  circle?: boolean;
}

export function Cropper({ src, imageRatio, area, onChange, ratio = null, circle = false }: CropperProps) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ corner: string | null; x: number; y: number; area: Area } | null>(null);
  const relative = ratio ? ratio / imageRatio : null;

  const at = (event: PointerEvent) => {
    const rect = box.current!.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  };
  const down = (event: PointerEvent<HTMLElement>) => {
    const corner = (event.target as HTMLElement).dataset["corner"] ?? null;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { corner, ...at(event), area };
  };
  const move = (event: PointerEvent) => {
    const start = drag.current;
    if (!start) return;
    const { x, y } = at(event);
    if (start.corner) onChange(dragCorner(start.area, start.corner, x, y, relative));
    else {
      onChange({
        ...start.area,
        x: limit(start.area.x + x - start.x, 0, 1 - start.area.width),
        y: limit(start.area.y + y - start.y, 0, 1 - start.area.height),
      });
    }
  };
  const up = () => { drag.current = null; };
  const key = (event: KeyboardEvent) => {
    const step = 0.01;
    const [dx, dy] = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key] ?? [0, 0];
    if (!dx && !dy) return;
    event.preventDefault();
    if (event.shiftKey) {
      // With a fixed shape one side leads and the other follows, also when it gets smaller.
      const width = area.width + dx + (relative ? dy * relative : 0);
      const height = relative ? width / relative : area.height + dy;
      onChange(dragCorner(area, "se", area.x + width, area.y + height, relative));
    } else onChange({ ...area, x: limit(area.x + dx, 0, 1 - area.width), y: limit(area.y + dy, 0, 1 - area.height) });
  };

  const percent = (value: number) => `${value * 100}%`;
  return (
    <div className="cropper checker">
      <div ref={box} className="crop-box" style={{ aspectRatio: imageRatio, "--ratio": imageRatio } as React.CSSProperties}>
        {src && <img src={src} alt="" draggable={false} />}
        <div
          className="crop-area" data-circle={circle || undefined} role="group" tabIndex={0} aria-label={T.crop.area}
          style={{ left: percent(area.x), top: percent(area.y), width: percent(area.width), height: percent(area.height) }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        >
          {["nw", "ne", "sw", "se"].map((corner) => <span key={corner} className={`corner ${corner}`} data-corner={corner} title={T.crop.corner} />)}
        </div>
      </div>
    </div>
  );
}
