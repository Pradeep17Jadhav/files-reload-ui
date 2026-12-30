import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { isConvex, type Quad, type Spot } from "../lib/geometry";
import { clamp } from "../lib/numbers";
import { T } from "../text/en";
import { PictureFrame, useFramePoint } from "./PictureFrame";

interface Props {
  src: string | undefined;
  /** Width by height of the picture. */
  imageRatio: number;
  corners: Quad;
  onChange(corners: Quad): void;
}

const STEP = 0.005;
const ARROWS: Record<string, [dx: number, dy: number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };
const pointsOf = (corners: Quad) => corners.map(({ x, y }) => `${x * 100},${y * 100}`);

/** The four corners of a sheet in a photo, each to drag on its own. */
export function SheetEditor({ src, imageRatio, corners, onChange }: Props) {
  const { frameRef, pointAt } = useFramePoint();
  const drag = useRef<{ corner: number; dx: number; dy: number } | null>(null);
  const move = (corner: number, { x, y }: Spot) => {
    const next = corners.map((spot, i) => (i === corner ? { x: clamp(x, 0, 1), y: clamp(y, 0, 1) } : spot)) as Quad;
    // A corner stops where the sheet would fold over.
    if (isConvex(next)) onChange(next);
  };
  const down = (event: PointerEvent<HTMLElement>, corner: number) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = pointAt(event);
    drag.current = { corner, dx: corners[corner]!.x - x, dy: corners[corner]!.y - y };
  };
  const key = (event: KeyboardEvent, corner: number) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const by = event.shiftKey ? 5 : 1;
    move(corner, { x: corners[corner]!.x + arrow[0] * by, y: corners[corner]!.y + arrow[1] * by });
  };
  const points = pointsOf(corners);
  return (
    <PictureFrame src={src} ratio={imageRatio} frameRef={frameRef} className="open">
      <svg className="sheet-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M0 0H100V100H0Z M${points.join("L")}Z`} />
        <polygon points={points.join(" ")} />
      </svg>
      {corners.map(({ x, y }, i) => (
        <button key={i} type="button" className="corner sheet-corner" aria-label={T.tool.scan.corners[i]} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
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
