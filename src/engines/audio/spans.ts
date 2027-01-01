import { clamp, sum } from "../../lib/numbers";
import type { Span } from "./types";

/** The shortest part that can be chosen, in seconds. */
export const SHORTEST = 0.05;

export const sizeOf = ({ start, end }: Span): number => end - start;
export const isWhole = ({ start, end }: Span, length: number): boolean => start <= 0.001 && end >= length - 0.001;

/** In order, and those that touch as one. */
export function merged(spans: readonly Span[]): Span[] {
  const out: Span[] = [];
  for (const span of [...spans].sort((a, b) => a.start - b.start)) {
    const last = out.at(-1);
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else out.push({ ...span });
  }
  return out;
}
/** Where parts lie over each other, that time counts once. */
export const lengthOfAll = (spans: readonly Span[]): number => sum(merged(spans).map(sizeOf));

/** What is left when these parts are taken out. */
export function around(spans: readonly Span[], length: number): Span[] {
  const out: Span[] = [];
  let at = 0;
  for (const { start, end } of merged(spans)) {
    if (start - at > 0.001) out.push({ start: at, end: start });
    at = Math.max(at, end);
  }
  if (length - at > 0.001) out.push({ start: at, end: length });
  return out;
}

/** With one edge somewhere else, as far as the other one and the longest length allow. */
export function withEdge(span: Span, edge: "start" | "end", seconds: number, length: number, longest = Infinity): Span {
  return edge === "start"
    ? { ...span, start: clamp(seconds, Math.max(0, span.end - longest), span.end - SHORTEST) }
    : { ...span, end: clamp(seconds, span.start + SHORTEST, Math.min(length, span.start + longest)) };
}

/** With an edge that was typed. It always goes where it was told to, and the other one moves along when it is in the way or too far. */
export function withTypedEdge(span: Span, edge: "start" | "end", seconds: number, length: number, longest = Infinity): Span {
  const at = clamp(seconds, 0, length);
  const next = { ...span, [edge]: at };
  if (sizeOf(next) >= SHORTEST && sizeOf(next) <= longest) return next;
  const size = clamp(sizeOf(span), SHORTEST, longest);
  return edge === "start"
    ? { start: Math.min(at, length - SHORTEST), end: Math.min(length, at + size) }
    : { start: Math.max(0, at - size), end: Math.max(at, SHORTEST) };
}
