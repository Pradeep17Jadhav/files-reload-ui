import type { Composition } from "../engines/image/compose";
import { FULL, type Area, type Size } from "./geometry";
import { keyOf } from "./keyOf";
import { clamp } from "./numbers";

/** Where several pictures go on one. The page draws this as it is, and the engine makes the file from it. */

/** Browsers cannot draw larger pictures than this everywhere. */
const LONGEST = 16_000;
const MOST_PIXELS = 80_000_000;

/** The same, made smaller where it would be too large for a browser. */
export function fitCanvas(whole: Composition): Composition {
  const { width, height, items } = whole;
  const scale = Math.min(1, LONGEST / Math.max(width, height), Math.sqrt(MOST_PIXELS / (width * height)));
  const by = (value: number) => value * scale;
  return {
    ...whole, width: Math.max(1, Math.round(by(width))), height: Math.max(1, Math.round(by(height))),
    items: items.map(({ at, radius, ...item }) => ({ ...item, radius: by(radius), at: { x: by(at.x), y: by(at.y), width: by(at.width), height: by(at.height) } })),
  };
}

export interface JoinSettings {
  direction: "down" | "across";
  /** Makes all equally wide, or equally high for a row. */
  match: boolean;
  /** Where the smaller ones go, unless all match. */
  align: "start" | "center" | "end";
  /** In percent of the widest, or of the highest in a row. */
  gap: number;
  /** The same room around all of them. */
  edge: boolean;
  /** In percent of the shorter side. */
  radius: number;
}

/** Pictures in a row or in a column. */
export function joinPictures(sizes: readonly Size[], { direction, match, align, gap, edge, radius }: JoinSettings): Composition {
  const down = direction === "down";
  const cross = Math.max(...sizes.map((size) => (down ? size.width : size.height)));
  const room = Math.round((cross * gap) / 100);
  const margin = edge ? room : 0;
  let along = margin;
  const items = sizes.map((size, source) => {
    const own = down ? size.width : size.height;
    const scale = match ? cross / own : 1;
    const [width, height] = [size.width * scale, size.height * scale];
    const free = cross - own * scale;
    const side = margin + (align === "start" ? 0 : align === "end" ? free : free / 2);
    const at: Area = down ? { x: side, y: along, width, height } : { x: along, y: side, width, height };
    along += (down ? height : width) + room;
    return { source, at, from: FULL, radius: (Math.min(width, height) * radius) / 100 };
  });
  const long = along - room + margin;
  const wide = cross + 2 * margin;
  return fitCanvas({ width: Math.round(down ? wide : long), height: Math.round(down ? long : wide), color: null, items });
}

/** What a person sees of a picture in its place: the middle, as parts of the picture, and how much closer than needed. */
export interface View {
  x: number;
  y: number;
  zoom: number;
}
export const MIDDLE: View = { x: 0.5, y: 0.5, zoom: 1 };

/** The part of a picture that fills a box. */
export function coverPart(size: Size, box: Size, { x, y, zoom }: View = MIDDLE): Area {
  const relative = box.width / box.height / (size.width / size.height);
  const width = Math.min(1, relative) / zoom;
  const height = Math.min(1, 1 / relative) / zoom;
  return { x: clamp(x - width / 2, 0, 1 - width), y: clamp(y - height / 2, 0, 1 - height), width, height };
}

/** A picture in a box, with the part of it that is seen. Further away than needed to fill the box, it takes less of it. */
export function placeIn(size: Size, box: Area, view: View): { at: Area; from: Area } {
  const relative = box.width / box.height / (size.width / size.height);
  const [width, height] = [Math.min(1, relative) / view.zoom, Math.min(1, 1 / relative) / view.zoom];
  if (width <= 1 && height <= 1) return { at: box, from: coverPart(size, box, view) };
  const [seenWidth, seenHeight] = [Math.min(1, width), Math.min(1, height)];
  const at = { width: (box.width * seenWidth) / width, height: (box.height * seenHeight) / height };
  return {
    at: { x: box.x + (box.width - at.width) / 2, y: box.y + (box.height - at.height) / 2, ...at },
    from: { x: clamp(view.x - seenWidth / 2, 0, 1 - seenWidth), y: clamp(view.y - seenHeight / 2, 0, 1 - seenHeight), width: seenWidth, height: seenHeight },
  };
}

/** How close a picture has to be to fill a shape, where 1 shows all of it. */
export const fillZoom = ({ width, height }: Size, ratio: number): number => Math.max((ratio * height) / width, width / height / ratio);

/** What a frame of some shape shows, in parts of the picture. It reaches over the edges where the picture does not fill it. */
export function frameOver(size: Size, ratio: number, { x, y, zoom }: View): Area {
  const relative = (ratio * size.height) / size.width;
  const [width, height] = [Math.max(1, relative) / zoom, Math.max(1, 1 / relative) / zoom];
  const middle = (at: number, length: number) => (length >= 1 ? 0.5 : clamp(at, length / 2, 1 - length / 2));
  return { x: middle(x, width) - width / 2, y: middle(y, height) - height / 2, width, height };
}

/** Closer or further away, while the spot at `at` (in parts of the frame) stays where it is. */
export function zoomView(size: Size, ratio: number, view: View, zoom: number, at: { x: number; y: number } = { x: 0.5, y: 0.5 }): View {
  const now = frameOver(size, ratio, view);
  const scale = view.zoom / zoom;
  return { x: now.x + now.width * (at.x + (0.5 - at.x) * scale), y: now.y + now.height * (at.y + (0.5 - at.y) * scale), zoom };
}

/** The pixels of the picture that such a frame shows. Where they fill it, they have its shape exactly, so that no thin line is left at a side. */
export function pixelsIn(size: Size, ratio: number, view: View): Area {
  const over = frameOver(size, ratio, view);
  const filled = over.width < 1 + 1e-6 && over.height < 1 + 1e-6;
  let width = clamp(Math.round(Math.min(1, over.width) * size.width), 1, size.width);
  let height = clamp(Math.round(Math.min(1, over.height) * size.height), 1, size.height);
  if (filled && ratio >= 1) {
    height = Math.min(height, Math.max(1, Math.floor((size.width + 0.499) / ratio)));
    width = Math.max(1, Math.round(height * ratio));
  } else if (filled) {
    width = Math.min(width, Math.max(1, Math.floor((size.height + 0.499) * ratio)));
    height = Math.max(1, Math.round(width / ratio));
  }
  const place = (start: number, length: number, all: number, part: number) => clamp(Math.round((start + length / 2) * all - part / 2), 0, all - part);
  return { x: place(over.x, over.width, size.width, width), y: place(over.y, over.height, size.height, height), width, height };
}

/** The place of a whole picture in the middle of a box. */
export function containPlace(size: Size, box: Size): Area {
  const scale = Math.min(box.width / size.width, box.height / size.height);
  const [width, height] = [size.width * scale, size.height * scale];
  return { x: (box.width - width) / 2, y: (box.height - height) / 2, width, height };
}

/** Lines of cells, one below the other. Each line is cut into its own number of cells. */
function linesOf(counts: readonly number[], first = 1): Area[] {
  const total = first + counts.length - 1;
  let y = 0;
  return counts.flatMap((count, line) => {
    const height = (line ? 1 : first) / total;
    const cells = Array.from({ length: count }, (_, i) => ({ x: i / count, y, width: 1 / count, height }));
    y += height;
    return cells;
  });
}
const sideways = (cells: readonly Area[]): Area[] => cells.map(({ x, y, width, height }) => ({ x: y, y: x, width: height, height: width }));

/** As even as possible, with the shorter lines first. */
const evenly = (count: number, lines: number): number[] => Array.from({ length: lines }, (_, i) => Math.floor((count + i) / lines));

export const MOST_CELLS = 16;

/** Ways to lay out a number of pictures, in parts of the whole. */
export function layoutsFor(count: number): Area[][] {
  if (count <= 1) return [[FULL]];
  const layouts: Area[][] = [];
  const close = Array.from({ length: count }, (_, i) => i + 1).sort((a, b) => Math.abs(a - Math.sqrt(count)) - Math.abs(b - Math.sqrt(count)));
  for (const lines of close.slice(0, 3)) {
    const counts = evenly(count, lines);
    layouts.push(linesOf(counts), linesOf(counts.toReversed()), sideways(linesOf(counts)));
  }
  // One large picture and the others beside it.
  const others = linesOf([1, count - 1], 2);
  const flipped = others.map((cell) => ({ ...cell, y: 1 - cell.y - cell.height }));
  layouts.push(others, sideways(others), flipped, sideways(flipped), linesOf([count]), linesOf(evenly(count, count)));
  return [...new Map(layouts.map((cells) => [keyOf(cells.map(({ x, y, width, height }) => [x, y, width, height].map((value) => value.toFixed(3)))), cells])).values()];
}

/** Pictures in the cells of a layout. `gap` and `radius` are in percent of the shorter side. */
export function collage(sizes: readonly Size[], views: readonly View[], cells: readonly Area[], whole: Size, gap: number, radius: number): Composition {
  const short = Math.min(whole.width, whole.height);
  const room = (short * gap) / 100;
  const [wide, high] = [whole.width - room, whole.height - room];
  return {
    ...whole, color: null,
    items: cells.map((cell, source) => {
      const box = { x: room + cell.x * wide, y: room + cell.y * high, width: cell.width * wide - room, height: cell.height * high - room };
      const { at, from } = placeIn(sizes[source]!, box, views[source]!);
      return { source, at, from, radius: Math.min((short * radius) / 100, at.width / 2, at.height / 2) };
    }),
  };
}

/** The order of the frames of an animation. */
export const frameOrder = (count: number, back: boolean): number[] =>
  Array.from({ length: back && count > 2 ? 2 * count - 2 : count }, (_, i) => (i < count ? i : 2 * count - 2 - i));

