import { MIME } from "../../lib/fileType";
import { drawing, pngOf } from "../../lib/pictures";
import { drawSvg } from "../../lib/svg";

/** How light a color like `#b80f6e` is for the eye, from 0 to 1, as WCAG measures it. */
function lightness(color: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(color.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Phones look for dark squares on something light. */
export const canBeRead = (color: string, background: string): boolean => (lightness(background) + 0.05) / (lightness(color) + 0.05) >= 4;

/** The code on the page as a file. In a PNG every square has the same whole number of pixels, so its edges are sharp. */
export async function savedAs(code: SVGElement, format: "png" | "svg", size: number, background: string): Promise<Blob> {
  const copy = code.cloneNode(true) as SVGElement;
  for (const name of ["class", "style", "role", "aria-label"]) copy.removeAttribute(name);
  copy.setAttribute("width", String(size));
  copy.setAttribute("height", String(size));
  const svg = new Blob([new XMLSerializer().serializeToString(copy)], { type: MIME.svg });
  if (format === "svg") return svg;
  const squares = Number(code.getAttribute("viewBox")!.split(" ")[2]);
  const picture = await drawSvg(svg, squares * Math.max(1, Math.floor(size / squares)));
  const { canvas, ctx } = drawing(size, size);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(picture, Math.floor((size - picture.width) / 2), Math.floor((size - picture.height) / 2));
  picture.close();
  return pngOf(canvas);
}
