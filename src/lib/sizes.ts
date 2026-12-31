import type { Size } from "./geometry";

/** Sides of square icons that sites, apps and shops ask for. */
export const ICON_SIDES = [16, 24, 32, 48, 64, 96, 128, 180, 192, 256, 512, 1024] as const;

/** `32x32`, for names of files and for settings. */
export const sizeName = ({ width, height }: Size): string => `${width}x${height}`;
export const sizeNamed = (name: string): Size => {
  const [width, height] = name.split("x").map(Number);
  return { width: width!, height: height! };
};

/** From small to large. */
export const bySize = (a: string, b: string): number => {
  const [one, two] = [sizeNamed(a), sizeNamed(b)];
  return one.width - two.width || one.height - two.height;
};
