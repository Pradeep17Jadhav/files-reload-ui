import { useRef, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { CORNERS, growArea, HANDLES, moveArea, type Area, type Size } from "../lib/geometry";
import { T } from "../text/en";
import { arrowStep } from "./pointer";
import { ZoomBox, type ZoomBoxProps } from "./Zoom";

/** Puts something over its part of the picture. */
export const areaStyle = ({ x, y, width, height }: Area): CSSProperties =>
  ({ left: `${x * 100}%`, top: `${y * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` });

interface Props extends HTMLAttributes<HTMLDivElement>, Pick<ZoomBoxProps, "actual" | "onPinch"> {
  src: string | undefined;
  alt?: string;
  /** The picture at 100%, in pixels of the page. */
  size: Size;
  frameRef?: Ref<HTMLDivElement>;
  /** What lies over the picture, placed by `areaStyle`. */
  children?: ReactNode;
}

/** A picture or a page to work on, as large as its place allows. */
export function PictureFrame({ src, alt = "", size, frameRef, className = "", actual = false, onPinch, children, ...rest }: Props) {
  return (
    <ZoomBox className="cropper checker" real={size} actual={actual} onPinch={onPinch}>
      <div ref={frameRef} className={`crop-box ${className}`} {...rest}>
        {src && <img src={src} alt={alt} draggable={false} />}
        {children}
      </div>
    </ZoomBox>
  );
}

/** Handles to change the size of what they are in. `data-corner` says which one was grabbed. */
export const Corners = () => CORNERS.map((corner) => <span key={corner} className={`corner ${corner}`} data-corner={corner} title={T.crop.corner} />);

/** The same with one more in the middle of each side. */
export const Handles = () => HANDLES.map((handle) => (
  <span key={handle} className={`corner ${handle}${handle.length === 1 ? " side" : ""}`} data-corner={handle} title={T.crop.corner} />
));

/** Where a pointer is, as parts of the frame. */
export function useFramePoint() {
  const frameRef = useRef<HTMLDivElement>(null);
  const pointAt = ({ clientX, clientY }: PointerEvent) => {
    const rect = frameRef.current!.getBoundingClientRect();
    return { x: (clientX - rect.left) / rect.width, y: (clientY - rect.top) / rect.height };
  };
  return { frameRef, pointAt };
}

/** Arrow keys move an area, and Shift with them changes its size. `null` for any other key. */
export function areaByKey(event: KeyboardEvent, area: Area, relative: number | null): Area | null {
  const step = arrowStep(event, 0.01);
  return step && (event.shiftKey ? growArea(area, ...step, relative) : moveArea(area, ...step));
}
