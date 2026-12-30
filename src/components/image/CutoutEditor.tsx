import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { drawStroke, type Stroke } from "../../engines/image/stroke";
import { clamp } from "../../lib/numbers";
import { T } from "../../text/en";
import { PictureFrame, useFramePoint } from "../PictureFrame";

interface Props {
  /** The picture without its background. */
  src: string | undefined;
  /** The whole picture, shown faintly while something is brought back. */
  original: string | undefined;
  ratio: number;
  /** Width of the brush, as a part of the width of the picture. */
  size: number;
  keep: boolean;
  onStroke(stroke: Stroke): void;
}

const STEP = 0.02;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

/** Corrects a cut-out with a brush, by pointer or by keyboard. */
export function CutoutEditor({ src, original, ratio, size, keep, onStroke }: Props) {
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
    if (element.width !== element.clientWidth) [element.width, element.height] = [element.clientWidth, element.clientHeight];
    else if (points.current.length === 1) clear();
    const ctx = element.getContext("2d")!;
    ctx.strokeStyle = keep ? "#2e9e78" : "#d9485f";
    drawStroke(ctx, { points: points.current.slice(-2), size, keep });
  };
  const end = () => {
    if (points.current?.length) onStroke({ points: points.current, size, keep });
    points.current = null;
  };
  const key = (event: KeyboardEvent) => {
    const now = ring ?? { x: 0.5, y: 0.5 };
    const arrow = ARROWS[event.key];
    if (arrow) setRing({ x: clamp(now.x + arrow[0], 0, 1), y: clamp(now.y + arrow[1], 0, 1) });
    else if (event.key === " " || event.key === "Enter") onStroke({ points: [[now.x, now.y]], size, keep });
    else return;
    event.preventDefault();
  };
  return (
    <PictureFrame src={src} ratio={ratio} frameRef={frameRef} className="brush clear" tabIndex={0} role="application" aria-label={T.tool.cutout.area}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        points.current = [];
        extend(event);
      }}
      onPointerMove={extend} onPointerUp={end} onPointerCancel={() => { points.current = null; clear(); }} onPointerLeave={() => setRing(null)}
      onFocus={() => setRing((now) => now ?? { x: 0.5, y: 0.5 })} onBlur={() => setRing(null)} onKeyDown={key}>
      {keep && original && <img className="ghost" src={original} alt="" draggable={false} />}
      <canvas ref={canvas} className="brush-line" />
      {ring && <span className="brush-ring" data-keep={keep || undefined} style={{ left: `${ring.x * 100}%`, top: `${ring.y * 100}%`, width: `${size * 100}%` }} />}
    </PictureFrame>
  );
}
