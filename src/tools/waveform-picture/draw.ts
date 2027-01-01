import { peaksOf } from "../../engines/audio/dsp";
import { lengthOf, type Pcm, type Span } from "../../engines/audio/types";

export interface WaveLook {
  width: number;
  height: number;
  style: "bars" | "round" | "line" | "solid";
  color: string;
  /** Where the color goes to from the left to the right, or `null`. */
  second: string | null;
  /** The width of a bar, and the space to the next one, in pixels. */
  bar: number;
  gap: number;
  /** `null` for none. */
  background: string | null;
}

export const hasBars = ({ style }: Pick<WaveLook, "style">): boolean => style === "bars" || style === "round";

/** A sound, or a part of it, as a drawing (SVG), which stays sharp at any size. */
export function drawWave(pcm: Pcm, look: WaveLook, part: Span | null = null): string {
  const { width, height, style, color, second, bar, gap, background } = look;
  const bars = hasBars(look);
  const step = Math.max(1, bars ? bar + gap : Math.round(width / 1600));
  const count = Math.max(1, Math.floor((width + (bars ? gap : 0)) / step));
  const peaks = peaksOf(pcm, count, part ? part.start * pcm.rate : 0, part ? Math.min(lengthOf(pcm), part.end * pcm.rate) : lengthOf(pcm));
  // As high as the picture, however quiet the sound is.
  const most = peaks.reduce((top, value) => Math.max(top, Math.abs(value)), 0) || 1;
  const middle = height / 2;
  const room = height * 0.45;
  const n = (value: number) => String(Math.round(value * 10) / 10);
  const highs = Array.from({ length: count }, (_, i) => (peaks[i * 2 + 1]! / most) * room);
  const lows = Array.from({ length: count }, (_, i) => (peaks[i * 2]! / most) * room);
  const paint = second ? "url(#colors)" : color;
  let shape: string;
  if (bars) {
    const left = (width - (count * step - (step - bar))) / 2;
    shape = highs.map((high, i) => {
      const half = Math.max(bar / 2, high, -lows[i]!);
      return `<rect x="${n(left + i * step)}" y="${n(middle - half)}" width="${n(bar)}" height="${n(half * 2)}"${style === "round" ? ` rx="${n(bar / 2)}"` : ""}/>`;
    }).join("");
    shape = `<g fill="${paint}">${shape}</g>`;
  } else if (style === "solid") {
    const top = highs.map((high, i) => `${n(i * step)},${n(middle - Math.max(0.5, high))}`);
    const bottom = lows.map((low, i) => `${n(i * step)},${n(middle + Math.max(0.5, -low))}`).reverse();
    shape = `<polygon fill="${paint}" points="${[...top, ...bottom].join(" ")}"/>`;
  } else {
    const points = highs.map((high, i) => `${n(i * step)},${n(middle - (i % 2 ? high : lows[i]!))}`);
    shape = `<polyline fill="none" stroke="${paint}" stroke-width="${n(Math.max(1, height / 250))}" stroke-linejoin="round" points="${points.join(" ")}"/>`;
  }
  const colors = second ? `<defs><linearGradient id="colors" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${width}" y2="0"><stop stop-color="${color}"/><stop offset="1" stop-color="${second}"/></linearGradient></defs>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${colors}${background ? `<rect width="100%" height="100%" fill="${background}"/>` : ""}${shape}</svg>`;
}
