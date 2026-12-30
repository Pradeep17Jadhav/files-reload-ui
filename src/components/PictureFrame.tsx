import { useRef, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { CORNERS, growArea, moveArea, type Area } from "../lib/geometry";
import { T } from "../text/en";

/** Puts something over its part of the picture. */
export const areaStyle = ({ x, y, width, height }: Area): CSSProperties =>
  ({ left: `${x * 100}%`, top: `${y * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` });

interface Props extends HTMLAttributes<HTMLDivElement> {
  src: string | undefined;
  alt?: string;
  /** Width by height of the picture. */
  ratio: number;
  frameRef?: Ref<HTMLDivElement>;
  /** What lies over the picture, placed by `areaStyle`. */
  children?: ReactNode;
}

/** A picture or a page to work on, as large as its place allows. */
export function PictureFrame({ src, alt = "", ratio, frameRef, className = "", children, ...rest }: Props) {
  return (
    <div className="cropper checker">
      <div ref={frameRef} className={`crop-box ${className}`} style={{ aspectRatio: ratio, "--ratio": ratio } as CSSProperties} {...rest}>
        {src && <img src={src} alt={alt} draggable={false} />}
        {children}
      </div>
    </div>
  );
}

/** Handles to change the size of what they are in. `data-corner` says which one was grabbed. */
export const Corners = () => CORNERS.map((corner) => <span key={corner} className={`corner ${corner}`} data-corner={corner} title={T.crop.corner} />);

/** Where a pointer is, as parts of the frame. */
export function useFramePoint() {
  const frameRef = useRef<HTMLDivElement>(null);
  const pointAt = ({ clientX, clientY }: PointerEvent) => {
    const rect = frameRef.current!.getBoundingClientRect();
    return { x: (clientX - rect.left) / rect.width, y: (clientY - rect.top) / rect.height };
  };
  return { frameRef, pointAt };
}

const STEP = 0.01;
const ARROWS: Record<string, [dx: number, dy: number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

/** Arrow keys move an area, and Shift with them changes its size. `null` for any other key. */
export function areaByKey(event: KeyboardEvent, area: Area, relative: number | null): Area | null {
  const arrow = ARROWS[event.key];
  if (!arrow) return null;
  event.preventDefault();
  return event.shiftKey ? growArea(area, ...arrow, relative) : moveArea(area, ...arrow);
}
