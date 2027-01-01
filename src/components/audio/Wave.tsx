import { useEffect, useMemo, useRef, type RefObject } from "react";
import { fadeAt, fitFades, peaksOf } from "../../engines/audio/dsp";
import { lengthOf, secondsOf, type Fades, type Pcm, type Span } from "../../engines/audio/types";
import { formatTime } from "../../lib/format";

/** Worked out once: so many at least, and this many for each second, so that little is left to read while a long sound is zoomed. */
const PEAKS = 8192;
const PEAKS_EACH_SECOND = 50;
/** Seconds from one number of the ruler to the next. */
const STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200];
/** Room for the ruler, in pixels. */
const RULER = 20;

interface Props {
  pcm: Pcm | null;
  zoom: number;
  scroller: RefObject<HTMLDivElement | null>;
  fades?: Fades | undefined;
  /** The sound has its fades already, so only their line is drawn. */
  faded?: boolean | undefined;
  /** The part that the fades belong to. All of it, when left out. */
  span?: Span | undefined;
}

/** Draws only what is in view, since a picture of a zoomed sound would be larger than browsers allow. */
export function Wave({ pcm, zoom, scroller, fades, faded = false, span }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const all = useMemo(() => (pcm ? peaksOf(pcm, Math.min(Math.max(PEAKS, Math.round(secondsOf(pcm) * PEAKS_EACH_SECOND)), lengthOf(pcm))) : null), [pcm]);
  const look = JSON.stringify([fades, faded, span]);
  useEffect(() => {
    const [box, target] = [scroller.current!, canvas.current!];
    let frame = 0;
    const draw = () => {
      const ratio = window.devicePixelRatio || 1;
      const place = target.parentElement!;
      const [width, height] = [Math.round(box.clientWidth * ratio), Math.round(place.clientHeight * ratio)];
      target.style.width = `${box.clientWidth}px`;
      if (target.width !== width || target.height !== height) [target.width, target.height] = [width, height];
      const pen = target.getContext("2d")!;
      pen.clearRect(0, 0, width, height);
      if (!pcm || !all || !width) return;
      const style = getComputedStyle(target);
      const seconds = secondsOf(pcm);
      const from = box.scrollLeft / (box.clientWidth * zoom);
      const to = from + 1 / zoom;
      const perSecond = width / ((to - from) * seconds);
      const xOf = (time: number) => (time - from * seconds) * perSecond;

      const ruler = RULER * ratio;
      pen.font = `${11 * ratio}px ${style.fontFamily}`;
      pen.textBaseline = "middle";
      const step = STEPS.find((value) => value * perSecond > 74 * ratio) ?? STEPS.at(-1)!;
      const digits = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
      pen.fillStyle = style.getPropertyValue("--uir-text-muted") || style.color;
      for (let n = Math.floor((from * seconds) / step); n * step <= to * seconds; n++) {
        const x = Math.round(xOf(n * step));
        pen.fillRect(x, ruler * 0.35, ratio, ruler * 0.65);
        pen.fillText(formatTime(n * step, digits), x + 4 * ratio, ruler * 0.55);
        for (let small = 1; small < 5; small++) pen.fillRect(Math.round(xOf((n + small / 5) * step)), ruler * 0.8, ratio, ruler * 0.2);
      }

      const part = span ?? { start: 0, end: seconds };
      const own = fades && (fades.in || fades.out) ? fitFades(fades, part.end - part.start) : null;
      const loudAt = (time: number) => {
        if (!own || time < part.start || time > part.end) return 1;
        return Math.min(own.in ? fadeAt(own.shape, (time - part.start) / own.in) : 1, own.out ? fadeAt(own.shape, (part.end - time) / own.out) : 1);
      };
      const room = height - ruler;
      const middle = ruler + room / 2;
      pen.fillStyle = style.color;
      const bar = Math.max(1, Math.round(ratio * 2));
      const gap = bar + Math.max(1, Math.round(ratio));
      const count = Math.ceil(width / gap);
      const known = all.length / 2;
      const peaks = known / zoom < count * 2 ? peaksOf(pcm, count, from * lengthOf(pcm), to * lengthOf(pcm)) : null;
      for (let i = 0; i < count; i++) {
        let [low, high] = [0, 0];
        if (peaks) [low, high] = [peaks[i * 2]!, peaks[i * 2 + 1]!];
        else {
          const first = Math.floor((from + ((to - from) * i) / count) * known);
          const last = Math.max(first + 1, Math.floor((from + ((to - from) * (i + 1)) / count) * known));
          for (let k = first; k < last && k < known; k++) { low = Math.min(low, all[k * 2]!); high = Math.max(high, all[k * 2 + 1]!); }
        }
        const scale = faded ? 1 : loudAt((from + ((to - from) * (i + 0.5)) / count) * seconds);
        const top = Math.min(1, high * scale);
        const bottom = Math.max(-1, low * scale);
        pen.fillRect(i * gap, Math.min(middle - (top * room) / 2, middle - ratio / 2), bar, Math.max(ratio, ((top - bottom) * room) / 2));
      }

      if (!own) return;
      pen.strokeStyle = style.getPropertyValue("--uir-text") || style.color;
      pen.lineWidth = 2 * ratio;
      pen.beginPath();
      let started = false;
      for (let x = 0; x <= width; x += ratio) {
        const time = from * seconds + x / perSecond;
        if (time < part.start || time > part.end) continue;
        const y = ruler + ratio * 2 + (1 - loudAt(time)) * (room - ratio * 4);
        if (started) pen.lineTo(x, y);
        else pen.moveTo(x, y);
        started = true;
      }
      pen.stroke();
    };
    const soon = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };
    soon();
    const sizes = new ResizeObserver(soon);
    sizes.observe(box);
    box.addEventListener("scroll", soon);
    // Light or dark.
    const looks = new MutationObserver(soon);
    looks.observe(document.documentElement, { attributes: true });
    return () => { cancelAnimationFrame(frame); sizes.disconnect(); looks.disconnect(); box.removeEventListener("scroll", soon); };
  }, [pcm, all, zoom, scroller, look]);
  return <canvas ref={canvas} className="wave" aria-hidden="true" />;
}
