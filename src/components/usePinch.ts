import { useEffect, useRef, type RefObject } from "react";
import { clamp } from "../lib/numbers";

/** Where it happened, on the screen. */
interface PinchAt {
  x: number;
  y: number;
  box: HTMLElement;
  /** What was under the pointer when it began. */
  target: Element;
}
/** `factor` is more than 1 to make something larger. */
export type Pinch = (factor: number, at: PinchAt) => void;

/** Safari tells about two fingers on a touchpad in its own way. */
type GestureEvent = MouseEvent & { scale: number };

const between = ([a, b]: Touch[]) => ({ x: (a!.clientX + b!.clientX) / 2, y: (a!.clientY + b!.clientY) / 2, apart: Math.hypot(a!.clientX - b!.clientX, a!.clientY - b!.clientY) });

/** Zooming with every kind of pointer: two fingers on a screen or a touchpad, and a wheel with Ctrl or Cmd. A plain wheel still scrolls. */
export function usePinch(ref: RefObject<HTMLElement | null>, onPinch: Pinch): void {
  const latest = useRef(onPinch);
  latest.current = onPinch;
  useEffect(() => {
    const box = ref.current!;
    const quit = new AbortController();
    const options = { passive: false, signal: quit.signal };
    let waiting: { factor: number; at: PinchAt } | null = null;
    let frame = 0;
    // Wheels and fingers are faster than the page can be drawn.
    const pinch = (factor: number, x: number, y: number, target: EventTarget | null) => {
      waiting = { factor: (waiting?.factor ?? 1) * factor, at: { x, y, box, target: target as Element } };
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        const { factor: all, at } = waiting!;
        waiting = null;
        latest.current(all, at);
      });
    };

    box.addEventListener("wheel", (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      // One notch of a wheel is a large number, and a finger on a touchpad gives many small ones.
      const turned = event.deltaMode === 0 ? event.deltaY : event.deltaY * 16;
      if (turned) pinch(Math.exp(-clamp(turned, -18, 18) * 0.01), event.clientX, event.clientY, event.target);
    }, options);

    let fingers: { x: number; y: number; apart: number; target: EventTarget } | null = null;
    box.addEventListener("touchstart", (event) => {
      if (event.touches.length !== 2) return;
      if (event.cancelable) event.preventDefault();
      // The first finger may have begun to draw or to move something, which was not meant.
      const { target } = event.touches[0]!;
      for (const pointerId of pressed) target.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId }));
      fingers = { ...between([...event.touches]), target };
    }, options);
    box.addEventListener("touchmove", (event) => {
      if (!fingers || event.touches.length !== 2) return;
      if (event.cancelable) event.preventDefault();
      const now = between([...event.touches]);
      box.scrollBy(fingers.x - now.x, fingers.y - now.y);
      if (now.apart > 0 && fingers.apart > 0) pinch(now.apart / fingers.apart, now.x, now.y, fingers.target);
      fingers = { ...now, target: fingers.target };
    }, options);
    const lift = (event: TouchEvent) => { if (event.touches.length < 2) fingers = null; };
    box.addEventListener("touchend", lift, options);
    box.addEventListener("touchcancel", lift, options);

    const pressed = new Set<number>();
    box.addEventListener("pointerdown", ({ pointerId, pointerType }) => { if (pointerType === "touch") pressed.add(pointerId); }, { signal: quit.signal, capture: true });
    for (const end of ["pointerup", "pointercancel"] as const) window.addEventListener(end, ({ pointerId }) => pressed.delete(pointerId), { signal: quit.signal });

    let scale = 1;
    box.addEventListener("gesturestart", (event) => {
      event.preventDefault();
      scale = 1;
    }, options);
    box.addEventListener("gesturechange", (event) => {
      event.preventDefault();
      const gesture = event as GestureEvent;
      // On a phone the same fingers come as touches too.
      if (!fingers && gesture.scale > 0) pinch(gesture.scale / scale, gesture.clientX, gesture.clientY, gesture.target);
      scale = gesture.scale;
    }, options);
    return () => {
      quit.abort();
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
