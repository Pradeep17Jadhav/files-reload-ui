import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Frame } from "../../engines/image/frame";
import { framed, sizeAfter } from "../../engines/image/size";
import type { Op } from "../../engines/image/types";
import { frameOver, pixelsIn, zoomView, type View } from "../../lib/arrange";
import type { Area } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { areaStyle, PictureFrame } from "../PictureFrame";
import { arrowStep, isMainPress } from "../pointer";
import { StageFigure } from "../Stage";
import type { ImageEntry } from "../workspace/entries";
import { ZoomButtons } from "../Zoom";
import { PlacedPicture } from "./Composed";

/** How far away and how close a picture can usually be. */
export const FARTHEST = 0.5;
export const CLOSEST = 8;
const STEP = 1.25;

interface Props {
  entry: ImageEntry;
  view: View;
  frame: Frame & { ratio: number };
  /** The closest zoom. */
  most: number;
  /** All edits, for the size of the result. */
  ops: Op[];
  onView(view: View): void;
}

/** A picture in a frame of another shape. It is dragged and zoomed inside of it, and drawn by the browser itself, so that it follows at once. */
export function Framing({ entry, view, frame, most, ops, onView }: Props) {
  const { image } = entry;
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; from: View } | null>(null);
  const over = frameOver(image, frame.ratio, view);
  const pixels = pixelsIn(image, frame.ratio, view);
  const from: Area = { x: pixels.x / image.width, y: pixels.y / image.height, width: pixels.width / image.width, height: pixels.height / image.height };
  const { size, x, y } = framed(frame, pixels);
  const at: Area = { x: x / size.width, y: y / size.height, width: pixels.width / size.width, height: pixels.height / size.height };
  const result = sizeAfter(image, ops);

  /** Moves the picture, by parts of what is seen on the stage. */
  const move = (start: View, dx: number, dy: number) => {
    const now = frameOver(image, frame.ratio, start);
    onView({ ...start, x: now.x + now.width / 2 - (dx * from.width) / at.width, y: now.y + now.height / 2 - (dy * from.height) / at.height });
  };
  const zoom = (factor: number, spot?: { x: number; y: number }) => {
    const rect = box.current!.getBoundingClientRect();
    // The room around the picture is not a part of what is zoomed.
    const part = (place: number, start: number, length: number, seen: number) => 0.5 + ((place - start) / length - 0.5) / seen;
    onView(zoomView(image, frame.ratio, view, clamp(view.zoom * factor, FARTHEST, most), spot && {
      x: part(spot.x, rect.left, rect.width, (at.width / from.width) * over.width), y: part(spot.y, rect.top, rect.height, (at.height / from.height) * over.height),
    }));
  };
  /** A button stops at the whole picture on its way. */
  const press = (factor: number) => zoom((view.zoom - 1) * (view.zoom * factor - 1) < -1e-6 ? 1 / view.zoom : factor);
  const cover = Math.max(1 / at.width, 1 / at.height);
  const end = () => { drag.current = null; };
  return (
    <StageFigure zoom={false} caption={(
      <>
        <span className="quick-size">{T.compose.size(result.width, result.height)}</span>
        <ZoomButtons onOut={() => press(1 / STEP)} onIn={() => press(STEP)}><span className="quick-size">{Math.round(view.zoom * 100)}%</span></ZoomButtons>
      </>
    )}>
      <PictureFrame src={undefined} size={size} frameRef={box} className="clear framing" style={frame.fill === "color" ? { background: frame.color } : {}}
        role="group" tabIndex={0} aria-label={TOOL.square.area}
        onPinch={(factor, spot) => { zoom(factor, spot); return true; }}
        onPointerDown={(event: PointerEvent<HTMLElement>) => {
          if (!isMainPress(event)) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, from: view };
        }}
        onPointerMove={(event: PointerEvent) => {
          const rect = box.current!.getBoundingClientRect();
          if (drag.current) move(drag.current.from, (event.clientX - drag.current.x) / rect.width, (event.clientY - drag.current.y) / rect.height);
        }}
        onPointerUp={end} onPointerCancel={end}
        onKeyDown={(event: KeyboardEvent) => { const step = arrowStep(event, 0.05); if (step) move(view, ...step); }}>
        {frame.fill === "blur" && (
          <div className="framing-back" aria-hidden="true">
            <div style={areaStyle({ x: 0.5 - (at.width * cover) / 2, y: 0.5 - (at.height * cover) / 2, width: at.width * cover, height: at.height * cover })}><PlacedPicture entry={entry} from={from} /></div>
          </div>
        )}
        <div className="placed" style={{ ...areaStyle(at), borderRadius: radiusOf(frame.radius, pixels) }}><PlacedPicture entry={entry} from={from} /></div>
      </PictureFrame>
    </StageFigure>
  );
}

/** Round corners as the engine makes them: in parts of the shorter side. */
function radiusOf(radius: number, { width, height }: Area): string {
  const corner = Math.min(0.5, radius) * Math.min(width, height);
  return `${(corner / width) * 100}% / ${(corner / height) * 100}%`;
}
