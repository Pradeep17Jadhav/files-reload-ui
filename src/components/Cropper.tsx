import { useRef, type PointerEvent, type ReactNode } from "react";
import { dragHandle, moveArea, scaleArea, type Area, type Handle, type Size } from "../lib/geometry";
import { T } from "../text/en";
import { areaByKey, areaStyle, Handles, PictureFrame, useFramePoint } from "./PictureFrame";
import { isMainPress } from "./pointer";

interface CropperProps {
  src: string | undefined;
  /** The picture at 100%, in pixels of the page. */
  size: Size;
  area: Area;
  onChange(area: Area): void;
  /** Width by height to keep, in pixels, or `null` for any shape. */
  ratio?: number | null;
  circle?: boolean;
  /** Drawn inside of the area, such as lines. */
  children?: ReactNode;
}

/** One area of a picture that stays, while the rest is dimmed. */
export function Cropper({ src, size, area, onChange, ratio = null, circle = false, children }: CropperProps) {
  const { frameRef, pointAt } = useFramePoint();
  const drag = useRef<{ handle: Handle | undefined; x: number; y: number; area: Area } | null>(null);
  const relative = ratio ? ratio / (size.width / size.height) : null;

  const down = (event: PointerEvent<HTMLElement>) => {
    if (!isMainPress(event)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { handle: (event.target as HTMLElement).dataset["corner"] as Handle | undefined, ...pointAt(event), area };
  };
  const move = (event: PointerEvent) => {
    const start = drag.current;
    if (!start) return;
    const { x, y } = pointAt(event);
    onChange(start.handle ? dragHandle(start.area, start.handle, x, y, relative) : moveArea(start.area, x - start.x, y - start.y));
  };
  const up = () => { drag.current = null; };

  return (
    <PictureFrame src={src} size={size} frameRef={frameRef} onPinch={(factor) => { onChange(scaleArea(area, factor)); return true; }}>
      <div className="crop-area" data-circle={circle || undefined} role="group" tabIndex={0} aria-label={T.crop.area} style={areaStyle(area)}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onKeyDown={(event) => { const next = areaByKey(event, area, relative); if (next) onChange(next); }}>
        {children}
        <Handles />
      </div>
    </PictureFrame>
  );
}
