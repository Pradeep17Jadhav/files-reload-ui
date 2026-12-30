import type { Area } from "../../lib/geometry";
import type { Surface } from "./canvas";

export type TextFont = "bold" | "plain" | "serif" | "hand";
export type TextAlign = "left" | "center" | "right";

/** Words in a box. The letters are as large as the box allows, so making the box larger makes them larger. */
export interface TextBox extends Area {
  text: string;
  font: TextFont;
  color: string;
  /** Around the letters, so that they can be read on any picture. */
  outline: string | null;
  align: TextAlign;
  capitals: boolean;
}

/** Fonts of the device, since none may come from elsewhere. */
const FONTS: Record<TextFont, string> = {
  bold: '900 #px Impact, "Haettenschweiler", "Arial Narrow Bold", "Anton", "Roboto Condensed", system-ui, sans-serif',
  plain: '600 #px system-ui, "Segoe UI", Roboto, "Noto Sans", sans-serif',
  serif: '600 #px Georgia, "Times New Roman", "Noto Serif", serif',
  hand: '400 #px "Segoe Script", "Snell Roundhand", "Bradley Hand", "Dancing Script", cursive',
};
const LINE = 1.12;

type Context = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

/** Breaks between words, and inside a word that is wider than the box. */
export function wrap(text: string, fits: (line: string) => boolean): string[] {
  return text.split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word;
      if (fits(longer)) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = word;
      while (line.length > 1 && !fits(line)) {
        let end = line.length - 1;
        while (end > 1 && !fits(line.slice(0, end))) end--;
        lines.push(line.slice(0, end));
        line = line.slice(end);
      }
    }
    return [...lines, line];
  });
}

/** The largest letters whose lines fit into the box. */
function fitText(ctx: Context, text: string, font: string, width: number, height: number): { size: number; lines: string[] } {
  // Measured once at a large size, since widths grow evenly with the size of the letters.
  ctx.font = font.replace("#", "100");
  const widths = new Map<string, number>();
  const widthOf = (line: string) => {
    if (!widths.has(line)) widths.set(line, ctx.measureText(line).width / 100);
    return widths.get(line)!;
  };
  const linesAt = (size: number) => wrap(text, (line) => widthOf(line) * size <= width);
  const words = text.split(/\s+/).filter(Boolean);
  let [low, high] = [1, height / LINE];
  for (let i = 0; i < 14; i++) {
    const size = (low + high) / 2;
    const whole = words.every((word) => widthOf(word) * size <= width);
    if (whole && linesAt(size).length * size * LINE <= height) low = size;
    else high = size;
  }
  return { size: low, lines: linesAt(low) };
}

export function drawTexts(source: Surface, texts: readonly TextBox[]): Surface {
  const { ctx, canvas } = source;
  for (const { text, font, color, outline, align, capitals, ...area } of texts) {
    const words = (capitals ? text.toLocaleUpperCase() : text).trim();
    if (!words) continue;
    const [x, y, width, height] = [area.x * canvas.width, area.y * canvas.height, area.width * canvas.width, area.height * canvas.height];
    ctx.save();
    // Room for the outline, which reaches over the letters.
    const { size, lines } = fitText(ctx, words, FONTS[font], width * 0.96, height * 0.98);
    ctx.font = FONTS[font].replace("#", String(size));
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.fillStyle = color;
    ctx.lineWidth = size * 0.12;
    if (outline) ctx.strokeStyle = outline;
    const at = align === "left" ? x + width * 0.02 : align === "right" ? x + width * 0.98 : x + width / 2;
    const top = y + (height - lines.length * size * LINE) / 2;
    lines.forEach((line, i) => {
      const middle = top + (i + 0.5) * size * LINE;
      if (outline) ctx.strokeText(line, at, middle);
      ctx.fillText(line, at, middle);
    });
    ctx.restore();
  }
  return source;
}
