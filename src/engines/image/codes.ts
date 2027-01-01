import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";
import { scaledSize, scaleToSide, type Area } from "../../lib/geometry";
import { loadFile, once } from "../load";
import { scaledPixels, type Surface } from "./canvas";

/** Without this, the package would ask another site for its engine. */
const engine = once(async () => {
  const wasmBinary = await loadFile(wasmUrl);
  await prepareZXingModule({ overrides: { wasmBinary, locateFile: (path: string) => path }, fireImmediately: true });
});

export interface FoundCode {
  text: string;
  /** Where it is, as a part of the picture. */
  area: Area;
}

/** Enough for most codes, and quick. Small codes in a large photo are looked for again with more pixels. */
const SIDES = [1600, 4000];

/** Every QR code in a picture, from top to bottom. */
export async function findCodes(image: Surface): Promise<FoundCode[]> {
  await engine();
  const { width, height } = image.canvas;
  for (const side of SIDES) {
    const scale = scaleToSide(image.canvas, side);
    const picture = scaledPixels(image, scaledSize(image.canvas, scale), "#fff");
    const found = await readBarcodes(picture, { formats: ["QRCode", "MicroQRCode", "RMQRCode"], textMode: "Plain" });
    if (!found.length && side < Math.max(width, height)) continue;
    return found.map(({ text, position }): FoundCode => {
      const corners = [position.topLeft, position.topRight, position.bottomLeft, position.bottomRight];
      const [xs, ys] = [corners.map(({ x }) => x / picture.width), corners.map(({ y }) => y / picture.height)];
      const [x, y] = [Math.max(0, Math.min(...xs)), Math.max(0, Math.min(...ys))];
      return { text, area: { x, y, width: Math.min(1, Math.max(...xs)) - x, height: Math.min(1, Math.max(...ys)) - y } };
    }).sort((a, b) => a.area.y - b.area.y || a.area.x - b.area.x);
  }
  return [];
}
