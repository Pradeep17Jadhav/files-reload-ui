import type { KeyboardEvent, PointerEvent } from "react";

/** The main button of a mouse, or the first finger. Nothing else should grab anything. */
export const isMainPress = ({ button, isPrimary }: Pick<PointerEvent, "button" | "isPrimary">): boolean => button === 0 && isPrimary;

const ARROWS: Readonly<Record<string, readonly [dx: number, dy: number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** How far an arrow key moves something, or `null` for any other key. The page stays where it is. */
export function arrowStep(event: Pick<KeyboardEvent, "key" | "preventDefault">, step: number): [dx: number, dy: number] | null {
  const arrow = ARROWS[event.key];
  if (!arrow) return null;
  event.preventDefault();
  return [arrow[0] * step, arrow[1] * step];
}
