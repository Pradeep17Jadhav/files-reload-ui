import type { ImageKind } from "../../lib/fileType";
import { sum } from "../../lib/numbers";

/** Reading, removing and adding EXIF without touching the picture itself. */

const text = (b: Uint8Array, at: number, length: number) => String.fromCharCode(...b.subarray(at, at + length));
const bytesOf = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const latin1 = (b: Uint8Array) => new TextDecoder("latin1").decode(b);
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

export function concat(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(sum(parts.map(({ length }) => length)));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

interface Piece {
  type: string;
  start: number;
  end: number;
  dataStart: number;
}

function jpegPieces(b: Uint8Array): { pieces: Piece[]; scan: number } {
  const pieces: Piece[] = [];
  let at = 2;
  while (at + 4 <= b.length && b[at] === 0xff) {
    const marker = b[at + 1]!;
    if (marker === 0xff) { at++; continue; }
    if (marker === 0xda || marker === 0xd9) break;
    const length = (b[at + 2]! << 8) | b[at + 3]!;
    pieces.push({ type: marker.toString(16), start: at, end: at + 2 + length, dataStart: at + 4 });
    at += 2 + length;
  }
  return { pieces, scan: at };
}

function pngPieces(b: Uint8Array): Piece[] {
  const pieces: Piece[] = [];
  const v = view(b);
  for (let at = 8; at + 12 <= b.length; ) {
    const end = at + 12 + v.getUint32(at);
    pieces.push({ type: text(b, at + 4, 4), start: at, end, dataStart: at + 8 });
    at = end;
  }
  return pieces;
}

function webpPieces(b: Uint8Array): Piece[] {
  const pieces: Piece[] = [];
  const v = view(b);
  for (let at = 12; at + 8 <= b.length; ) {
    const size = v.getUint32(at + 4, true);
    const end = at + 8 + size + (size & 1);
    pieces.push({ type: text(b, at, 4), start: at, end: Math.min(end, b.length), dataStart: at + 8 });
    at = end;
  }
  return pieces;
}

/** The outer boxes of a JPEG XL, AVIF or HEIC file. A JPEG XL without them has nothing but the picture. */
function boxPieces(b: Uint8Array): Piece[] {
  const pieces: Piece[] = [];
  const v = view(b);
  for (let at = 0; at + 8 <= b.length; ) {
    const size = v.getUint32(at);
    // 0 is up to the end, and 1 says that a longer number follows.
    const end = size === 0 ? b.length : size === 1 && at + 16 <= b.length ? at + Number(v.getBigUint64(at + 8)) : at + size;
    if (end <= at) break;
    pieces.push({ type: text(b, at + 4, 4), start: at, end: Math.min(end, b.length), dataStart: at + 8 });
    at = end;
  }
  return pieces;
}

/** What holds the details in each format. */
const isPngDetail = ({ type }: Piece) => /^(eXIf|tEXt|zTXt|iTXt|tIME)$/.test(type);
const isWebpDetail = ({ type }: Piece) => type === "EXIF" || type === "XMP ";
/** Details, packed details, and what is needed to turn it back into the JPEG it was, with the details of that. */
const isJxlDetail = ({ type }: Piece) => /^(Exif|xml |jumb|brob|jbrd)$/.test(type);
/** AVIF and HEIC files list what is inside by type. The number of each thing before its type takes 2 or 4 bytes. */
const listsDetail = (list: Uint8Array) => /infe.{8}(?:..)?(Exif|mime)/s.test(latin1(list));
/** Date, camera, author, XMP, IPTC, copyright, Photoshop, EXIF and GPS. */
const TIFF_DETAILS = new Set([271, 272, 306, 315, 700, 33723, 33432, 34377, 34665, 34853]);

const isJpegExif = (b: Uint8Array, p: Piece) => p.type === "e1" && text(b, p.dataStart, 4) === "Exif";

/** The TIFF block inside the EXIF part, if there is one. */
export function readExif(b: Uint8Array, kind: ImageKind): Uint8Array | null {
  if (kind === "jpg") {
    const piece = jpegPieces(b).pieces.find((p) => isJpegExif(b, p));
    return piece ? b.slice(piece.dataStart + 6, piece.end) : null;
  }
  if (kind === "png") {
    const piece = pngPieces(b).find((p) => p.type === "eXIf");
    return piece ? b.slice(piece.dataStart, piece.end - 4) : null;
  }
  if (kind === "webp") {
    const piece = webpPieces(b).find((p) => p.type === "EXIF");
    if (!piece) return null;
    const data = b.slice(piece.dataStart, piece.end);
    return text(data, 0, 4) === "Exif" ? data.slice(6) : data;
  }
  return null;
}

/** The entries of the first list in a TIFF block, with the place of each value. */
function tiffEntries(tiff: Uint8Array): { tag: number; at: number; little: boolean }[] {
  if (tiff.length < 14) return [];
  const little = tiff[0] === 0x49;
  const v = view(tiff);
  const start = v.getUint32(4, little) + 2;
  if (start > tiff.length) return [];
  const count = Math.min(v.getUint16(start - 2, little), Math.floor((tiff.length - start) / 12));
  return Array.from({ length: count }, (_, i) => ({ tag: v.getUint16(start + i * 12, little), at: start + i * 12 + 8, little }));
}
const orientationAt = (tiff: Uint8Array) => tiffEntries(tiff).find(({ tag }) => tag === 0x0112);

export function readOrientation(tiff: Uint8Array | null): number {
  const found = tiff && orientationAt(tiff);
  const value = found ? view(tiff).getUint16(found.at, found.little) : 1;
  return value >= 1 && value <= 8 ? value : 1;
}

/** For pixels that were already turned the right way up. */
export function uprightExif(tiff: Uint8Array): Uint8Array {
  const copy = tiff.slice();
  const found = orientationAt(copy);
  if (found) view(copy).setUint16(found.at, 1, found.little);
  return copy;
}

/** An EXIF block that holds nothing but the orientation. */
function orientationOnly(orientation: number): Uint8Array {
  const tiff = new Uint8Array(26);
  const v = view(tiff);
  tiff.set(bytesOf("MM\0*"));
  v.setUint32(4, 8);
  v.setUint16(8, 1);
  v.setUint16(10, 0x0112);
  v.setUint16(12, 3);
  v.setUint32(14, 1);
  v.setUint16(18, orientation);
  return tiff;
}

let crcTable: Uint32Array | undefined;
function crc32(b: Uint8Array): number {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });
  let crc = 0xffffffff;
  for (const byte of b) crc = crcTable[(crc ^ byte) & 255]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function jpegExifSegment(tiff: Uint8Array): Uint8Array {
  const length = tiff.length + 8;
  return concat([Uint8Array.of(0xff, 0xe1, length >> 8, length & 255), bytesOf("Exif\0\0"), tiff]);
}

function webpChunk(type: string, data: Uint8Array): Uint8Array {
  const head = new Uint8Array(8);
  head.set(bytesOf(type));
  view(head).setUint32(4, data.length, true);
  return concat([head, data, new Uint8Array(data.length & 1)]);
}

function webpFile(chunks: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const body = concat(chunks);
  const head = new Uint8Array(12);
  head.set(bytesOf("RIFF"));
  view(head).setUint32(4, body.length + 4, true);
  head.set(bytesOf("WEBP"), 8);
  return concat([head, body]);
}

/** Formats that metadata can be written to. */
export const keepsMetadata = (format: string): boolean => format === "jpg" || format === "png" || format === "webp";

export function addExif(
  b: Uint8Array, format: string, tiff: Uint8Array, width: number, height: number, alpha: boolean,
): Uint8Array<ArrayBuffer> {
  if (format === "jpg" && tiff.length < 65_000) {
    return concat([b.subarray(0, 2), jpegExifSegment(tiff), b.subarray(2)]);
  }
  if (format === "png") {
    const chunk = new Uint8Array(tiff.length + 12);
    const v = view(chunk);
    v.setUint32(0, tiff.length);
    chunk.set(bytesOf("eXIf"), 4);
    chunk.set(tiff, 8);
    v.setUint32(tiff.length + 8, crc32(chunk.subarray(4, tiff.length + 8)));
    return concat([b.subarray(0, 33), chunk, b.subarray(33)]);
  }
  if (format === "webp") {
    const pieces = webpPieces(b);
    let header = pieces.find((p) => p.type === "VP8X");
    const vp8x = header ? b.slice(header.dataStart, header.end) : new Uint8Array(10);
    if (!header) {
      vp8x[0] = alpha ? 0x10 : 0;
      for (let i = 0; i < 3; i++) {
        vp8x[4 + i] = ((width - 1) >> (8 * i)) & 255;
        vp8x[7 + i] = ((height - 1) >> (8 * i)) & 255;
      }
    }
    vp8x[0]! |= 0x08;
    return webpFile([
      webpChunk("VP8X", vp8x),
      ...pieces.filter((p) => p.type !== "VP8X" && p.type !== "EXIF").map((p) => b.subarray(p.start, p.end)),
      webpChunk("EXIF", tiff),
    ]);
  }
  return concat([b]);
}

/** The same file without its details, or `null` when they only go by writing the picture again. */
export function withoutDetails(b: Uint8Array, kind: ImageKind): Uint8Array<ArrayBuffer> | null {
  if (kind === "jpg" || kind === "png" || kind === "webp" || kind === "jxl") return stripMetadata(b, kind);
  // A TIFF can hold them in more places than those we look at.
  return kind === "tiff" || hasMetadata(b, kind) ? null : concat([b]);
}

/** Removes camera, location and text data. Keeps the color profile and which way is up, since both change the look. */
export function stripMetadata(b: Uint8Array, kind: ImageKind): Uint8Array<ArrayBuffer> {
  if (kind === "jpg") {
    const { pieces, scan } = jpegPieces(b);
    const orientation = readOrientation(readExif(b, "jpg"));
    // e0 is JFIF, e2 the color profile, ee Adobe's color note. The other app parts and comments go.
    const keep = pieces.filter((p) => {
      if (p.type === "e2") return text(b, p.dataStart, 11) === "ICC_PROFILE";
      return p.type === "e0" || p.type === "ee" || !/^(e.|fe)$/.test(p.type);
    });
    return concat([
      b.subarray(0, 2),
      ...(orientation > 1 ? [jpegExifSegment(orientationOnly(orientation))] : []),
      ...keep.map((p) => b.subarray(p.start, p.end)),
      withoutJpegTail(b.subarray(scan)),
    ]);
  }
  if (kind === "png") {
    return concat([b.subarray(0, 8), ...pngPieces(b).filter((p) => !isPngDetail(p)).map((p) => b.subarray(p.start, p.end))]);
  }
  if (kind === "webp") {
    const chunks = webpPieces(b).filter((p) => !isWebpDetail(p)).map((p) => b.slice(p.start, p.end));
    for (const chunk of chunks) if (text(chunk, 0, 4) === "VP8X") chunk[8]! &= ~0x0c;
    return webpFile(chunks);
  }
  if (kind === "jxl" && hasMetadata(b, kind)) return concat(boxPieces(b).filter((p) => !isJxlDetail(p)).map((p) => b.subarray(p.start, p.end)));
  return concat([b]);
}

/** Phones add things after the end of a JPEG, such as a second picture or a short film. */
function withoutJpegTail(scan: Uint8Array): Uint8Array {
  let at = 0;
  while (at + 1 < scan.length) {
    if (scan[at] !== 0xff) { at++; continue; }
    const marker = scan[at + 1]!;
    if (marker === 0xd9) return scan.subarray(0, at + 2);
    if (marker === 0 || marker === 0xff || (marker >= 0xd0 && marker <= 0xd7)) { at += marker === 0xff ? 1 : 2; continue; }
    if (at + 3 >= scan.length) break;
    at += 2 + ((scan[at + 2]! << 8) | scan[at + 3]!);
  }
  return scan;
}

export function hasMetadata(b: Uint8Array, kind: ImageKind): boolean {
  if (kind === "jpg") {
    return jpegPieces(b).pieces.some((p) => p.type === "e1" || p.type === "ed" || p.type === "fe");
  }
  if (kind === "png") return pngPieces(b).some(isPngDetail);
  if (kind === "webp") return webpPieces(b).some(isWebpDetail);
  if (kind === "jxl") return boxPieces(b).some(isJxlDetail);
  if (kind === "tiff") return tiffEntries(b).some(({ tag }) => TIFF_DETAILS.has(tag));
  if (kind === "heic") return listsDetail(b.subarray(0, HEIC_HEAD));
  if (kind === "avif") {
    const boxes = boxPieces(b);
    const list = boxes.find(({ type }) => type === "meta");
    // Without a list, or with a film beside it, nobody can tell. Then it counts as having them.
    return !list || boxes.some(({ type }) => type === "moov") || listsDetail(b.subarray(list.start, list.end));
  }
  // Every camera writes its name and the date into these.
  return kind === "raw";
}

/** The description of a HEIC file is at its start, and much smaller than this. */
const HEIC_HEAD = 300_000;

/** More color or depth than the 8-bit sRGB that a canvas keeps. */
export function isWideColor(b: Uint8Array, kind: ImageKind): boolean {
  const wideName = (part: Uint8Array) => /P3|Adobe RGB|ProPhoto|Rec\.? ?2020|BT\.? ?2020/i.test(latin1(part).replaceAll("\0", ""));
  if (kind === "heic") {
    const head = latin1(b.subarray(0, HEIC_HEAD));
    const profile = /colr(?:prof|rICC)/.exec(head);
    // Either a color profile with a name, or the number 12, which stands for Display P3.
    return profile ? wideName(b.subarray(profile.index, profile.index + 1000)) : head.includes("colrnclx\0\x0c");
  }
  if (kind === "jpg") {
    return jpegPieces(b).pieces.some((p) => p.type === "e2" && wideName(b.subarray(p.dataStart, Math.min(p.end, p.dataStart + 4000))));
  }
  if (kind === "png") {
    const profile = pngPieces(b).find((p) => p.type === "iCCP");
    return b[24] === 16 || (!!profile && wideName(b.subarray(profile.dataStart, profile.dataStart + 80)));
  }
  if (kind === "webp") {
    return webpPieces(b).some((p) => p.type === "ICCP" && wideName(b.subarray(p.dataStart, Math.min(p.end, p.dataStart + 4000))));
  }
  return false;
}

/** Width and height from the header, before anything is decoded. `null` when it takes a decoder to know. */
export function readSize(b: Uint8Array, kind: ImageKind): { width: number; height: number } | null {
  const v = view(b);
  try {
    if (kind === "png") return { width: v.getUint32(16), height: v.getUint32(20) };
    if (kind === "gif") return { width: v.getUint16(6, true), height: v.getUint16(8, true) };
    if (kind === "bmp") return { width: Math.abs(v.getInt32(18, true)), height: Math.abs(v.getInt32(22, true)) };
    if (kind === "jpg") {
      const frame = jpegPieces(b).pieces.find((p) => /^c[0-9a-f]$/.test(p.type) && !/^c[48c]$/.test(p.type));
      return frame ? { width: v.getUint16(frame.dataStart + 3), height: v.getUint16(frame.dataStart + 1) } : null;
    }
    if (kind === "webp" && text(b, 12, 4) === "VP8X") {
      const u24 = (at: number) => b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16);
      return { width: u24(24) + 1, height: u24(27) + 1 };
    }
  } catch {
    // A file cut off in its header. The decoder says so.
  }
  return null;
}

/** Counts pictures in a GIF, up to two: more than one means it moves. */
export function isAnimatedGif(b: Uint8Array): boolean {
  let at = 13 + (b[10]! & 0x80 ? 3 << ((b[10]! & 7) + 1) : 0);
  let frames = 0;
  while (at < b.length) {
    const block = b[at];
    if (block === 0x2c) {
      if (++frames > 1) return true;
      const packed = b[at + 9]!;
      at += 11 + (packed & 0x80 ? 3 << ((packed & 7) + 1) : 0);
    } else if (block === 0x21) at += 2;
    else return false;
    while (b[at]) at += b[at]! + 1;
    at++;
  }
  return false;
}

export const isAnimatedPngOrWebp = (b: Uint8Array, kind: ImageKind): boolean =>
  kind === "png" ? pngPieces(b).some((p) => p.type === "acTL")
  : kind === "webp" ? webpPieces(b).some((p) => p.type === "ANIM")
  : false;
