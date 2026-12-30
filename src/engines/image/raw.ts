import { AppError } from "../../lib/errors";
import { readExif, readOrientation, readSize } from "./metadata";

/** Every camera RAW file has JPG pictures inside, for the screen of the camera. The largest is often as large as the photo itself. */
export interface RawPreview {
  jpg: Uint8Array<ArrayBuffer>;
  /** The EXIF number of the way up, when the JPG does not say it itself. */
  orientation: number;
}

/** From the start of a JPG to its end, or `null` when it is something else, such as the RAW data itself, which some cameras also pack this way. */
function jpgAt(b: Uint8Array, start: number): number | null {
  let at = start + 2;
  while (at + 4 < b.length) {
    if (b[at] !== 0xff) return null;
    const type = b[at + 1]!;
    if (type === 0xff) {
      at++;
      continue;
    }
    // Without loss, with arithmetic coding, or out of place. Browsers show none of these.
    if (type === 0xc3 || (type >= 0xc5 && type <= 0xcf && type !== 0xc8 && type !== 0xcc) || type < 0xc0) return null;
    const length = (b[at + 2]! << 8) | b[at + 3]!;
    if (length < 2) return null;
    at += 2 + length;
    if (type !== 0xda) continue;
    // The picture itself. In there 0xff is followed by 0, by a restart mark, or by the next part.
    for (at = b.indexOf(0xff, at); at >= 0 && at + 1 < b.length; at = b.indexOf(0xff, at + 1)) {
      const next = b[at + 1]!;
      if (next === 0xd9) return at + 2;
      if (next !== 0 && next !== 0xff && (next < 0xd0 || next > 0xd7)) break;
    }
    if (at < 0) return null;
  }
  return null;
}

export function rawPreview(b: Uint8Array): RawPreview {
  let best: { from: number; to: number; pixels: number } | null = null;
  for (let at = b.indexOf(0xff); at >= 0 && at + 3 < b.length; at = b.indexOf(0xff, at + 1)) {
    if (b[at + 1] !== 0xd8 || b[at + 2] !== 0xff) continue;
    const to = jpgAt(b, at);
    if (!to) continue;
    const size = readSize(b.subarray(at, to), "jpg");
    const pixels = size ? size.width * size.height : 0;
    if (pixels > (best?.pixels ?? 0)) best = { from: at, to, pixels };
    at = to - 1;
  }
  if (!best) throw new AppError("no-raw-preview");
  const jpg = new Uint8Array(b.subarray(best.from, best.to));
  const isTiff = (b[0] === 0x49 && b[1] === 0x49) || (b[0] === 0x4d && b[1] === 0x4d);
  return { jpg, orientation: readExif(jpg, "jpg") || !isTiff ? 1 : readOrientation(b) };
}
