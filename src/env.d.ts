/// <reference types="vite/client" />
declare module "virtual:licenses" {
  const list: { name: string; version: string; license: string; url: string; text: string }[];
  export default list;
}
declare module "gifenc" {
  export function quantize(rgba: Uint8Array | Uint8ClampedArray, colors: number): number[][];
  export function applyPalette(rgba: Uint8Array | Uint8ClampedArray, palette: number[][]): Uint8Array;
  export function GIFEncoder(): {
    writeFrame(index: Uint8Array, width: number, height: number, options: { palette: number[][]; delay?: number; repeat?: number; dispose?: number; transparent?: boolean; transparentIndex?: number }): void;
    finish(): void;
    bytes(): Uint8Array;
  };
}
declare module "*.mjs" {
  export const HEADERS: Record<string, string>;
}
