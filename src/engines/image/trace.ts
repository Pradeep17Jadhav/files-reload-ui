import tracer from "imagetracerjs";
import { MIME } from "../../lib/fileType";
import { scaledSize, scaleToSide } from "../../lib/geometry";
import { scaledPixels, type Surface } from "./canvas";

export interface TraceOptions {
  /** How many colors the drawing has. */
  colors: number;
  detail: "simple" | "normal" | "fine";
}

/** Longest side of what is traced, and the smallest spot that is kept, in pixels. */
const DETAIL = { simple: { side: 500, spot: 24, blur: 2 }, normal: { side: 900, spot: 10, blur: 1 }, fine: { side: 1400, spot: 4, blur: 0 } } as const;

/** Turns the areas of one color in a picture into shapes, so that it stays sharp at any size. */
export function trace(image: Surface, { colors, detail }: TraceOptions): Blob {
  const { side, spot, blur } = DETAIL[detail];
  const { width, height } = image.canvas;
  const small = scaledPixels(image, scaledSize(image.canvas, scaleToSide(image.canvas, side)));
  const svg = tracer.imagedataToSVG(small, {
    numberofcolors: colors, colorquantcycles: 4, pathomit: spot, blurradius: blur, blurdelta: 24, ltres: 0.8, qtres: 0.8, roundcoords: 1, viewbox: true, strokewidth: 0.6, linefilter: true, desc: false,
  });
  // The drawing says the size of the picture it came from.
  return new Blob([svg.replace("<svg ", `<svg width="${width}" height="${height}" `)], { type: MIME.svg });
}
