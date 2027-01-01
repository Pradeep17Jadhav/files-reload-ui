import { clamp } from "./numbers";

export interface Size {
  width: number;
  height: number;
}

/** Parts of the whole, from 0 to 1, from the top left. */
export interface Area extends Size {
  x: number;
  y: number;
}
export const FULL: Area = { x: 0, y: 0, width: 1, height: 1 };

/** One of nine places: top, middle or bottom, then left, center or right. */
export type Anchor = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br";

/** A place, as parts of the whole. */
export interface Spot {
  x: number;
  y: number;
}

/** The upright box between two opposite corners, whichever comes first. */
export const areaBetween = (a: Spot, b: Spot): Area =>
  ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) });

export const radians = (degrees: number): number => (degrees * Math.PI) / 180;
/** The same turn, from 0 up to 360 degrees. */
export const wholeTurn = (degrees: number): number => ((degrees % 360) + 360) % 360;

export type Corner = "nw" | "ne" | "sw" | "se";
export const CORNERS: readonly Corner[] = ["nw", "ne", "sw", "se"];

/** The same shape in whole pixels, never less than one. */
export const scaledSize = ({ width, height }: Size, scale: number): Size => ({
  width: Math.max(1, Math.round(width * scale)),
  height: Math.max(1, Math.round(height * scale)),
});

/** How much smaller something has to be for its longer side to fit. Never makes it larger. */
export const scaleToSide = ({ width, height }: Size, side: number): number => Math.min(1, side / Math.max(width, height));

export const swapSides = ({ width, height }: Size): Size => ({ width: height, height: width });

/** The same area in whole pixels, never outside of the picture and never empty. */
export function areaInPixels(area: Area, { width, height }: Size): Area {
  const x = clamp(Math.round(area.x * width), 0, width - 1);
  const y = clamp(Math.round(area.y * height), 0, height - 1);
  return { x, y, width: clamp(Math.round(area.width * width), 1, width - x), height: clamp(Math.round(area.height * height), 1, height - y) };
}

/** Where an area lies after the whole was turned to the right by a quarter. */
export const turnArea = ({ x, y, width, height }: Area): Area => ({ x: 1 - y - height, y: x, width: height, height: width });

const SMALLEST = 0.01;

/** The largest area of a shape around the middle of another area. `ratio` is width by height, in pixels. */
export function fitRatio(area: Area, ratio: number, imageRatio: number): Area {
  const relative = ratio / imageRatio;
  let { width, height } = area;
  if (width / height > relative) width = height * relative;
  else height = width / relative;
  return { x: area.x + (area.width - width) / 2, y: area.y + (area.height - height) / 2, width, height };
}

/** Moves one corner while the opposite one stays. `relative` is width by height to keep, as parts of the whole. */
export function dragCorner(area: Area, corner: Corner, x: number, y: number, relative: number | null): Area {
  const west = corner.includes("w");
  const north = corner.includes("n");
  const fixedX = west ? area.x + area.width : area.x;
  const fixedY = north ? area.y + area.height : area.y;
  const roomX = west ? fixedX : 1 - fixedX;
  const roomY = north ? fixedY : 1 - fixedY;
  let width = clamp(west ? fixedX - x : x - fixedX, SMALLEST, roomX);
  let height = clamp(north ? fixedY - y : y - fixedY, SMALLEST, roomY);
  if (relative) {
    width = Math.min(Math.max(width, height * relative), roomX, roomY * relative);
    height = width / relative;
  }
  return { x: west ? fixedX - width : fixedX, y: north ? fixedY - height : fixedY, width, height };
}

/** One of the corners or the sides. */
export type Handle = Corner | "n" | "e" | "s" | "w";
export const HANDLES: readonly Handle[] = [...CORNERS, "n", "e", "s", "w"];

/** The same for a side, which only changes one measure, unless there is a shape to keep. */
export function dragHandle(area: Area, handle: Handle, x: number, y: number, relative: number | null): Area {
  switch (handle) {
    // A side of a fixed shape leads, so the measure across it starts from nothing.
    case "n": case "s": return dragCorner(area, handle === "n" ? "ne" : "se", relative ? area.x : area.x + area.width, y, relative);
    case "e": case "w": return dragCorner(area, handle === "e" ? "se" : "sw", x, relative ? area.y : area.y + area.height, relative);
    default: return dragCorner(area, handle, x, y, relative);
  }
}

/** Moves an area, without leaving the whole. */
export const moveArea = (area: Area, dx: number, dy: number): Area => ({
  ...area, x: clamp(area.x + dx, 0, 1 - area.width), y: clamp(area.y + dy, 0, 1 - area.height),
});

/** Makes an area larger or smaller at its right and lower side. With a fixed shape one side leads and the other follows. */
export function growArea(area: Area, dx: number, dy: number, relative: number | null): Area {
  const width = area.width + dx + (relative ? dy * relative : 0);
  const height = relative ? width / relative : area.height + dy;
  return dragCorner(area, "se", area.x + width, area.y + height, relative);
}

/** Makes an area larger or smaller around its middle. It keeps its shape, and stays inside of the whole. */
export function scaleArea(area: Area, factor: number): Area {
  const scale = clamp(factor, SMALLEST / Math.min(area.width, area.height), Math.min(1 / area.width, 1 / area.height));
  const [width, height] = [area.width * scale, area.height * scale];
  return moveArea({ x: area.x + (area.width - width) / 2, y: area.y + (area.height - height) / 2, width, height }, 0, 0);
}

/** The upright box around a box that leans by an angle in degrees. */
export function leaningBox({ width, height }: Size, angle: number): Size {
  const rad = radians(angle);
  const [cos, sin] = [Math.abs(Math.cos(rad)), Math.abs(Math.sin(rad))];
  return { width: width * cos + height * sin, height: width * sin + height * cos };
}

/** Where a point of a picture is after the picture was turned around its middle, by an angle in radians. */
export function turnedPoint({ x, y }: Spot, from: Size, to: Size, angle: number): Spot {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [dx, dy] = [x - from.width / 2, y - from.height / 2];
  return { x: to.width / 2 + dx * cos - dy * sin, y: to.height / 2 + dx * sin + dy * cos };
}

/** Where the middle of a box goes, so that it sits at one of nine places with a margin. */
export function anchorPoint(anchor: Anchor, whole: Size, box: Size, margin: number): [x: number, y: number] {
  const at = (index: number, total: number, size: number) =>
    index === 1 ? total / 2 : index === 0 ? margin + size / 2 : total - margin - size / 2;
  return [at("lcr".indexOf(anchor[1]!), whole.width, box.width), at("tmb".indexOf(anchor[0]!), whole.height, box.height)];
}

/** The middles of a mark that is repeated all over, in rows that are shifted like bricks. */
export function* tilePoints(whole: Size, box: Size): Generator<[x: number, y: number]> {
  const gap = Math.max(whole.width, whole.height) * 0.05;
  const stepX = box.width + gap;
  const stepY = box.height + gap;
  for (let y = box.height / 2, row = 0; y - box.height / 2 < whole.height; y += stepY, row++) {
    for (let x = row % 2 ? 0 : stepX / 2; x - box.width / 2 < whole.width; x += stepX) yield [x, y];
  }
}

/** Four corners of a sheet that lies at an angle: top left, top right, bottom right, bottom left. */
export type Quad = [Spot, Spot, Spot, Spot];

/** The corners of an upright area. */
export const quadOf = ({ x, y, width, height }: Area): Quad =>
  [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];

const crossing = (a: Spot, b: Spot, c: Spot): number => (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);

/** Whether the corners go round in order without a dent, which straightening needs. */
export const isConvex = (quad: Quad): boolean => quad.every((spot, i) => crossing(spot, quad[(i + 1) % 4]!, quad[(i + 2) % 4]!) > 1e-4);
