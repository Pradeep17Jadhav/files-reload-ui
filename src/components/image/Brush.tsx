import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { drawLine, type Line } from "../../engines/image/stroke";
import type { Size } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { T } from "../../text/en";
import { PictureFrame, useFramePoint } from "../PictureFrame";
import { arrowStep, isMainPress } from "../pointer";

/** What the brush does, by its color: takes away or hides, or brings back. */
const TINTS = { away: "#d9485f", back: "#2e9e78" } as const;

interface Props {
  /** The picture with everything that was painted before. */
  src: string | undefined;
  /** Shown faintly over it, such as what could be brought back. */
  ghost?: string | undefined;
  /** The picture at 100%, in pixels of the page. */
  picture: Size;
  /** Width of the brush, as a part of the width of the picture. */
  size: number;
  tint?: keyof typeof TINTS;
  onLine(line: Line): void;
}

/** A picture to paint on, by pointer or by keyboard. What a line does is up to the tool. */
export function Brush({ src, ghost, picture, size, tint = "away", onLine }: Props) {
  const { frameRef, pointAt } = useFramePoint();
  const canvas = useRef<HTMLCanvasElement>(null);
  const points = useRef<[number, number][] | null>(null);
  const [ring, setRing] = useState<{ x: number; y: number } | null>(null);
  const clear = () => {
    const ctx = canvas.current?.getContext("2d");
    ctx?.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  };
  // The new picture has the line in it.
  useEffect(() => { if (!points.current) clear(); }, [src]);

  const extend = (event: PointerEvent) => {
    const at = pointAt(event);
    setRing(at);
    if (!points.current) return;
    points.current.push([at.x, at.y]);
    const element = canvas.current!;
    // Zoomed far in, a line of fewer pixels is as good, and does not need a huge canvas.
    const width = Math.min(element.clientWidth, 2000);
    if (element.width !== width) [element.width, element.height] = [width, Math.round((width * element.clientHeight) / element.clientWidth)];
    else if (points.current.length === 1) clear();
    const ctx = element.getContext("2d")!;
    ctx.strokeStyle = TINTS[tint];
    drawLine(ctx, { points: points.current.slice(-2), size });
  };
  const end = () => {
    if (points.current?.length) onLine({ points: points.current, size });
    points.current = null;
  };
  const key = (event: KeyboardEvent) => {
    const now = ring ?? { x: 0.5, y: 0.5 };
    const step = arrowStep(event, 0.02);
    if (step) return setRing({ x: clamp(now.x + step[0], 0, 1), y: clamp(now.y + step[1], 0, 1) });
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    onLine({ points: [[now.x, now.y]], size });
  };
  return (
    <PictureFrame src={src} size={picture} frameRef={frameRef} className="brush clear" tabIndex={0} role="application" aria-label={T.brush.area}
      onPointerDown={(event) => {
        if (!isMainPress(event)) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        points.current = [];
        extend(event);
      }}
      onPointerMove={extend} onPointerUp={end} onPointerCancel={() => { points.current = null; clear(); }} onPointerLeave={() => setRing(null)}
      onFocus={() => setRing((now) => now ?? { x: 0.5, y: 0.5 })} onBlur={() => setRing(null)} onKeyDown={key}>
      {ghost && <img className="ghost" src={ghost} alt="" draggable={false} />}
      <canvas ref={canvas} className="brush-line" />
      {ring && <span className="brush-ring" style={{ left: `${ring.x * 100}%`, top: `${ring.y * 100}%`, width: `${size * 100}%`, "--tint": TINTS[tint] } as CSSProperties} />}
    </PictureFrame>
  );
}
