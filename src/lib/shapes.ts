import type { Size } from "./geometry";

/** Common shapes, as width by height. */
export const RATIOS = ["1:1", "4:5", "5:4", "3:4", "4:3", "2:3", "3:2", "9:16", "16:9"] as const;

/** Width by height, or `null` for any shape. `original` is the shape of `size`. */
export function ratioOf(shape: string, { width, height }: Size): number | null {
  if (shape === "free") return null;
  if (shape === "original") return width / height;
  if (shape === "circle") return 1;
  const [w, h] = shape.split(":").map(Number);
  return w && h ? w / h : null;
}
