import {
  createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode,
} from "react";
import { Button } from "uireload/components/button";
import { IconButton } from "uireload/components/icon-button";
import { Menu } from "uireload/components/menu";
import { Text } from "uireload/components/text";
import Add from "uireload/icons/Add";
import ChevronDown from "uireload/icons/ChevronDown";
import Remove from "uireload/icons/Remove";
import type { Size } from "../lib/geometry";
import { clamp } from "../lib/numbers";
import { LEVELS, nextLevel } from "../lib/zoom";
import { T } from "../text/en";
import { usePinch, type Pinch } from "./usePinch";

/** The thing in a `ZoomBox` that gets larger. */
const contentOf = (box: HTMLElement) => box.querySelector<HTMLElement>(".crop-box, .sheet, .fitted");
/** Browsers get into trouble with larger elements. */
const LARGEST = 30_000;

interface Zoom {
  /** 1 is the real size. `null` fits the place, whatever its size. */
  zoom: number | null;
  /** What it comes down to on the screen. */
  shown: number;
  boxes: number;
  add(box: HTMLElement, real: Size): () => void;
  measure(): void;
  zoomTo(zoom: number | null, at?: { x: number; y: number; box: HTMLElement }): void;
  zoomBy: Pinch;
  follow(box: HTMLElement): void;
}
const ZoomContext = createContext<Zoom | null>(null);

/** Everything in it is zoomed together, with one `ZoomBar`. */
export function ZoomScope({ children }: { children: ReactNode }) {
  const [zoom, setZoom] = useState<number | null>(null);
  const [shown, setShown] = useState(1);
  const [boxes, setBoxes] = useState(0);
  const all = useRef(new Map<HTMLElement, Size>());
  const now = useRef<{ zoom: number | null; fit: number }>({ zoom: null, fit: 1 });
  /** What has to stay under the pointer. */
  const anchors = useRef<{ box: HTMLElement; x: number; y: number; partX: number; partY: number }[]>([]);

  const value = useMemo<Omit<Zoom, "zoom" | "shown" | "boxes">>(() => {
    const measure = () => {
      const [first] = all.current;
      const width = first && contentOf(first[0])?.offsetWidth;
      if (!width) return;
      const scale = width / first[1].width;
      if (now.current.zoom === null) now.current.fit = scale;
      setShown(scale);
    };
    const zoomTo: Zoom["zoomTo"] = (next, at) => {
      const { fit } = now.current;
      const side = Math.max(1, ...[...all.current.values()].map(({ width, height }) => Math.max(width, height)));
      const to = next === null ? null : clamp(next, Math.min(0.1, fit), Math.max(fit, Math.min(Math.max(8, fit * 8), LARGEST / side)));
      const from = at?.box.getBoundingClientRect();
      anchors.current = [...all.current.keys()].flatMap((box) => {
        const [place, rect] = [box.getBoundingClientRect(), contentOf(box)?.getBoundingClientRect()];
        if (!rect?.width) return [];
        const x = place.left + (at && from ? at.x - from.left : place.width / 2);
        const y = place.top + (at && from ? at.y - from.top : place.height / 2);
        return [{ box, x, y, partX: (x - rect.left) / rect.width, partY: (y - rect.top) / rect.height }];
      });
      now.current.zoom = to;
      setZoom(to);
    };
    return {
      measure, zoomTo,
      add: (box, real) => {
        all.current.set(box, real);
        setBoxes(all.current.size);
        measure();
        return () => {
          all.current.delete(box);
          setBoxes(all.current.size);
        };
      },
      zoomBy: (factor, { x, y, box }) => zoomTo((now.current.zoom ?? now.current.fit) * factor, { x, y, box }),
      // Two pages beside each other show the same part.
      follow: (box) => {
        if (all.current.size < 2 || !box.matches(":hover, :focus-within")) return;
        for (const other of all.current.keys()) if (other !== box) other.scrollTo(box.scrollLeft, box.scrollTop);
      },
    };
  }, []);

  useLayoutEffect(() => {
    for (const { box, x, y, partX, partY } of anchors.current) {
      const rect = contentOf(box)?.getBoundingClientRect();
      if (rect) box.scrollBy(rect.left + partX * rect.width - x, rect.top + partY * rect.height - y);
    }
    anchors.current = [];
    value.measure();
  }, [zoom, value]);

  return <ZoomContext value={useMemo(() => ({ ...value, zoom, shown, boxes }), [value, zoom, shown, boxes])}>{children}</ZoomContext>;
}

/** Whether there is anything to zoom, for those who make room for a `ZoomBar`. */
export const useCanZoom = (): boolean => !!useContext(ZoomContext)?.boxes;

/** How many pixels of the screen something takes when it is zoomed, by its real width. 0 while it fits its place. */
export function useZoomedWidth(width: number): number {
  const zoom = useContext(ZoomContext)?.zoom ?? null;
  return zoom === null ? 0 : width * zoom * (typeof devicePixelRatio === "number" ? devicePixelRatio : 1);
}

export interface ZoomBoxProps extends HTMLAttributes<HTMLDivElement> {
  /** At 100%, in pixels of the page. */
  real: Size;
  /** Never larger than it is, until a person zooms in. */
  actual?: boolean;
  /** Can be moved by dragging. Not for places where a drag does something else. */
  pan?: boolean;
  /** Takes the zoom for something else, such as the size of a crop area. Says whether it did. */
  onPinch?: ((...pinch: Parameters<Pinch>) => boolean) | undefined;
}

/** The place of a picture or a page. Zoomed by fingers, a touchpad, a wheel with Ctrl, the keys + - 0, or a `ZoomBar`. It scrolls when it has to. */
export function ZoomBox({ real, actual = false, pan = false, onPinch, className = "", style, children, ...rest }: ZoomBoxProps) {
  const scope = useContext(ZoomContext);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const zoom = scope?.zoom ?? null;
  const { width, height } = real;
  const pinch: Pinch = (...args) => { if (!onPinch?.(...args)) scope?.zoomBy(...args); };
  usePinch(box, pinch);

  useLayoutEffect(() => scope?.add(box.current!, { width, height }), [scope?.add, width, height]);
  useEffect(() => {
    if (!scope) return;
    const observer = new ResizeObserver(() => scope.measure());
    observer.observe(box.current!);
    const content = contentOf(box.current!);
    if (content) observer.observe(content);
    return () => observer.disconnect();
  }, [scope?.measure, !children]);

  const key = (event: KeyboardEvent<HTMLElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey || (event.target as HTMLElement).matches("input:not([type=range]), textarea, select")) return;
    const factor = event.key === "+" || event.key === "=" ? 1.1 : event.key === "-" ? 1 / 1.1 : null;
    if (factor === null && event.key !== "0") return;
    event.preventDefault();
    if (factor === null) return scope?.zoomTo(null);
    const rect = box.current!.getBoundingClientRect();
    pinch(factor, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, box: box.current!, target: event.target as Element });
  };
  // The wheel button moves the view everywhere, and the main button where it has nothing else to do. Fingers scroll by themselves.
  const down = (event: PointerEvent<HTMLElement>) => {
    if (zoom === null || event.pointerType !== "mouse" || !(event.button === 1 || (pan && event.button === 0))) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY };
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    event.stopPropagation();
    event.currentTarget.scrollBy(drag.current.x - event.clientX, drag.current.y - event.clientY);
    drag.current = { x: event.clientX, y: event.clientY };
  };
  const up = () => { drag.current = null; };
  return (
    <div ref={box} className={`zoom-box ${className}`} data-zoomed={zoom !== null || undefined} data-pan={pan || undefined}
      {...(pan ? { tabIndex: 0, role: "group", "aria-label": T.zoom.area } : {})}
      style={{ ...style, ["--ratio" as string]: width / height, ...(zoom !== null ? { "--zoom-width": `${width * zoom}px` } : actual ? { "--zoom-most": `${width}px` } : {}) } as CSSProperties}
      onKeyDown={key} onPointerDownCapture={down} onPointerMoveCapture={move} onPointerUp={up} onPointerCancel={up} onScroll={() => scope?.follow(box.current!)} {...rest}>
      {children}
    </div>
  );
}

/** Buttons to zoom, and a list of levels. */
export function ZoomBar() {
  const scope = useContext(ZoomContext);
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  if (!scope?.boxes) return null;
  const { shown, zoom, zoomTo } = scope;
  const percent = `${Math.round(shown * 100)}%`;
  return (
    <ZoomButtons onOut={() => zoomTo(nextLevel(shown, -1))} onIn={() => zoomTo(nextLevel(shown, 1))}>
      <Button ref={anchor} size="sm" variant="ghost" endIcon={<ChevronDown />} aria-label={T.zoom.level(percent)} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{percent}</Button>
      <Menu label={T.zoom.label} anchor={anchor} open={open} onOpenChange={setOpen} placement="top"
        onAction={(id) => { zoomTo(id === "fit" ? null : Number(id)); setOpen(false); }}
        items={[
          { id: "fit", label: T.zoom.fit, role: "menuitemradio", checked: zoom === null },
          { type: "separator" },
          ...LEVELS.map((level) => ({ id: String(level), label: level === 1 ? T.zoom.real : `${level * 100}%`, role: "menuitemradio" as const, checked: zoom === level })),
        ]} />
    </ZoomButtons>
  );
}

/** Smaller and larger, with something in between. */
export function ZoomButtons({ onOut, onIn, outLabel = T.zoom.out, inLabel = T.zoom.in, children }: { onOut(): void; onIn(): void; outLabel?: string; inLabel?: string; children?: ReactNode }) {
  return (
    <span className="zoom-bar" role="group" aria-label={T.zoom.label}>
      <IconButton size="sm" variant="ghost" aria-label={outLabel} title={T.zoom.how(outLabel)} onClick={onOut}><Remove /></IconButton>
      {children}
      <IconButton size="sm" variant="ghost" aria-label={inLabel} title={T.zoom.how(inLabel)} onClick={onIn}><Add /></IconButton>
    </span>
  );
}

/** Words about what zooming does here, where it does not change the view. */
export const ZoomHint = ({ children }: { children: ReactNode }) => <Text as="span" size="sm" tone="muted" className="zoom-hint">{children}</Text>;
