import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Handle, Size } from "../lib/geometry";
import { clamp } from "../lib/numbers";
import { T } from "../text/en";
import { Handles, PictureFrame, useFramePoint } from "./PictureFrame";
import { arrowStep, isMainPress } from "./pointer";

interface Props {
  src: string | undefined;
  original: Size;
  size: Size;
  /** Keeps the shape of the original. */
  lock: boolean;
  /** The size in words. */
  label: string;
  smallest?: number;
  largest?: number;
  /** How large 1 of the size is on the screen at 100%. */
  scale?: number;
  /** What is on it keeps its shape, on white, as on a page. */
  paper?: boolean;
  /** Never shown larger than it is, until a person zooms in. */
  actual?: boolean;
  onChange(size: Size): void;
}

const share = (part: number, whole: number) => `${(part / whole) * 100}%`;
const box = (size: Size, room: Size) => ({ width: share(size.width, room.width), height: share(size.height, room.height) });

/** A picture or a page with handles to change its size, beside a dashed line around the size that it had. */
export function SizeFrame({ src, original, size, lock, label, smallest = 1, largest = Infinity, scale = 1, actual = false, paper = false, onChange }: Props) {
  const { frameRef, pointAt } = useFramePoint();
  const handle = useRef<Handle | null>(null);
  /** The scale stays the same during a drag, or the handle would run away from the pointer. */
  const [held, setHeld] = useState<Size | null>(null);
  const room = held ?? { width: Math.max(original.width, size.width) * 1.2, height: Math.max(original.height, size.height) * 1.2 };

  const change = (width: number, height: number, leads: "width" | "height" | "both") => {
    const grown = leads === "width" ? width / original.width : leads === "height" ? height / original.height : Math.max(width / original.width, height / original.height);
    const next = lock ? { width: original.width * grown, height: original.height * grown } : { width, height };
    onChange({ width: clamp(next.width, smallest, largest), height: clamp(next.height, smallest, largest) });
  };
  /** What is left of slow zooming, which would be lost when the size is rounded. */
  const rest = useRef({ of: 0, factor: 1 });
  const down = (event: PointerEvent<HTMLElement>) => {
    const grabbed = (event.target as HTMLElement).dataset["corner"] as Handle | undefined;
    if (!grabbed || !isMainPress(event)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    handle.current = grabbed;
    setHeld(room);
  };
  const move = (event: PointerEvent) => {
    const side = handle.current;
    if (!side) return;
    const { x, y } = pointAt(event);
    // It grows from its middle, so each side is half the way.
    const [width, height] = [Math.abs(x - 0.5) * 2 * room.width, Math.abs(y - 0.5) * 2 * room.height];
    if (side === "e" || side === "w") change(width, size.height, "width");
    else if (side === "n" || side === "s") change(size.width, height, "height");
    else change(width, height, "both");
  };
  const up = () => {
    handle.current = null;
    setHeld(null);
  };
  const key = (event: KeyboardEvent) => {
    const step = arrowStep(event, 0.01);
    if (step) change(size.width + step[0] * original.width, size.height - step[1] * original.height, step[0] ? "width" : "height");
  };
  return (
    <PictureFrame src={undefined} size={{ width: room.width * scale, height: room.height * scale }} actual={actual} frameRef={frameRef} className="clear open size-room"
      onPinch={(factor) => {
        // Both sides together, whatever the shape is now.
        const by = clamp(factor * (rest.current.of === size.width ? rest.current.factor : 1), smallest / Math.min(size.width, size.height), largest / Math.max(size.width, size.height));
        rest.current = { of: size.width, factor: by };
        onChange({ width: size.width * by, height: size.height * by });
        return true;
      }}>
      <span className="size-before" style={box(original, room)} />
      <div className="size-now" data-paper={paper || undefined} role="group" tabIndex={0} aria-label={T.resize.area(label)} style={box(size, room)}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        {src && <img src={src} alt="" draggable={false} />}
        <Handles />
      </div>
      <output className="size-label">{label}</output>
    </PictureFrame>
  );
}
