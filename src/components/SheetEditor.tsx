import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { isConvex, type Quad, type Size, type Spot } from "../lib/geometry";
import { clamp } from "../lib/numbers";
import { TOOL } from "../text/tools";
import { PictureFrame, useFramePoint } from "./PictureFrame";
import { arrowStep, isMainPress } from "./pointer";

interface Props {
  src: string | undefined;
  /** The picture at 100%, in pixels of the page. */
  size: Size;
  corners: Quad;
  onChange(corners: Quad): void;
}

const pointsOf = (corners: Quad) => corners.map(({ x, y }) => `${x * 100},${y * 100}`);

/** The four corners of a sheet in a photo, each to drag on its own. */
export function SheetEditor({ src, size, corners, onChange }: Props) {
  const { frameRef, pointAt } = useFramePoint();
  const drag = useRef<{ corner: number; dx: number; dy: number } | null>(null);
  const move = (corner: number, { x, y }: Spot) => {
    const next = corners.map((spot, i) => (i === corner ? { x: clamp(x, 0, 1), y: clamp(y, 0, 1) } : spot)) as Quad;
    // A corner stops where the sheet would fold over.
    if (isConvex(next)) onChange(next);
  };
  const down = (event: PointerEvent<HTMLElement>, corner: number) => {
    if (!isMainPress(event)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = pointAt(event);
    drag.current = { corner, dx: corners[corner]!.x - x, dy: corners[corner]!.y - y };
  };
  const key = (event: KeyboardEvent, corner: number) => {
    const step = arrowStep(event, event.shiftKey ? 0.025 : 0.005);
    if (step) move(corner, { x: corners[corner]!.x + step[0], y: corners[corner]!.y + step[1] });
  };
  const points = pointsOf(corners);
  return (
    <PictureFrame src={src} size={size} frameRef={frameRef} className="open">
      <svg className="sheet-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M0 0H100V100H0Z M${points.join("L")}Z`} />
        <polygon points={points.join(" ")} />
      </svg>
      {corners.map(({ x, y }, i) => (
        <button key={i} type="button" className="corner sheet-corner" aria-label={TOOL.scan.corners[i]} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
          onPointerDown={(event) => down(event, i)} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            const at = pointAt(event);
            move(drag.current.corner, { x: at.x + drag.current.dx, y: at.y + drag.current.dy });
          }}
          onKeyDown={(event) => key(event, i)} />
      ))}
    </PictureFrame>
  );
}
