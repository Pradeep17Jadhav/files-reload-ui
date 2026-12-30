import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button } from "uireload/components/button";
import { Stack } from "uireload/components/stack";
import { drawnInk, paintStrokes, type Ink, type Point } from "../lib/ink";
import { T } from "../text/en";

const t = T.tool.sign;

/** A place to sign with a mouse, a pen or a finger. */
export function SignaturePad({ color, onInk }: { color: string; onInk(ink: Ink | null): void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  /** The line that is being drawn right now. */
  const line = useRef<Point[] | null>(null);
  /** Nothing is sent before the first line, or an empty pad would take a signature away. */
  const touched = useRef(false);
  const send = useRef(onInk);
  send.current = onInk;

  const redraw = (all: readonly Point[][]) => {
    const element = canvas.current!;
    const scale = devicePixelRatio || 1;
    element.width = Math.round(element.clientWidth * scale);
    element.height = Math.round(element.clientHeight * scale);
    paintStrokes(element.getContext("2d")!, all, scale, color);
  };
  useEffect(() => {
    redraw(strokes);
    if (!touched.current) return;
    const { clientWidth, clientHeight } = canvas.current!;
    let gone = false;
    void drawnInk(strokes, clientWidth, clientHeight, color).then((ink) => { if (!gone) send.current(ink); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, color]);

  /** Where the pointer was since the last event, which can be several places. */
  const pointsOf = ({ nativeEvent }: PointerEvent): Point[] => {
    const rect = canvas.current!.getBoundingClientRect();
    const all = nativeEvent.getCoalescedEvents?.() ?? [];
    return (all.length ? all : [nativeEvent]).map(({ clientX, clientY }) => [clientX - rect.left, clientY - rect.top]);
  };
  const extend = (event: PointerEvent) => {
    if (!line.current) return;
    line.current.push(...pointsOf(event));
    redraw([...strokes, line.current]);
  };
  const end = () => {
    const stroke = line.current;
    line.current = null;
    touched.current = true;
    if (stroke) setStrokes((now) => [...now, stroke]);
  };

  return (
    <Stack spacing={1}>
      <canvas ref={canvas} className="signature-pad" role="img" aria-label={t.pad}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          line.current = [];
          extend(event);
        }}
        onPointerMove={extend} onPointerUp={end} onPointerCancel={() => { line.current = null; redraw(strokes); }} />
      <Stack direction="row" spacing={1}>
        <Button size="sm" disabled={!strokes.length} onClick={() => setStrokes((now) => now.slice(0, -1))}>{t.undo}</Button>
        <Button size="sm" disabled={!strokes.length} onClick={() => setStrokes([])}>{t.clear}</Button>
      </Stack>
    </Stack>
  );
}
