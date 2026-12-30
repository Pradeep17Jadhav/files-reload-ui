import { AppError } from "./errors";

export type ImageKind = "jpg" | "png" | "webp" | "avif" | "gif" | "bmp" | "ico" | "tiff" | "heic" | "svg" | "jxl" | "psd" | "raw";
/** Written by some tools, but opened by none. */
export type TextKind = "txt" | "json" | "html" | "csv";
/** Everything that tools can write but not open. */
export type OutKind = TextKind | "xlsx";
/** What tools can open. */
export type InputKind = ImageKind | "pdf";
export type FileKind = InputKind | OutKind;

/** What tools say they take. */
export type FileGroup = "pdf" | "image";
export const isText = (kind: FileKind): kind is TextKind => ["txt", "json", "html", "csv"].includes(kind);
export const isInput = (kind: FileKind): kind is InputKind => !isText(kind) && kind !== "xlsx";
export const groupOf = (kind: InputKind): FileGroup => (kind === "pdf" ? "pdf" : "image");

/** The others are read by this site before they can be shown. */
export const shownByBrowsers = (kind: FileKind): boolean => ["jpg", "png", "webp", "gif", "bmp", "ico", "avif"].includes(kind);

export const MIME: Record<FileKind, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  bmp: "image/bmp",
  ico: "image/x-icon",
  tiff: "image/tiff",
  heic: "image/heic",
  svg: "image/svg+xml",
  jxl: "image/jxl",
  pdf: "application/pdf",
  txt: "text/plain",
  json: "application/json",
  html: "text/html",
  csv: "text/csv",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  psd: "image/vnd.adobe.photoshop",
  raw: "image/x-raw",
};

/** Values for the `accept` attribute. Extensions matter: many systems do not know the newer types. */
export const ACCEPT: Record<FileGroup, string> = {
  pdf: "application/pdf,.pdf",
  image: "image/*,.jpg,.jpeg,.jfif,.png,.webp,.avif,.gif,.bmp,.ico,.tif,.tiff,.heic,.heif,.svg,.jxl,.psd,.psb,.dng,.nef,.nrw,.arw,.sr2,.cr2,.cr3,.raf,.orf,.rw2,.pef,.srw",
};

/** RAW files that begin like a TIFF. Only for these the name decides, since nothing at their start tells them apart. */
const RAW_NAME = /\.(dng|nef|nrw|arw|sr2|srf|cr2|pef|srw|3fr|erf|iiq|rwl)$/i;

const ascii = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.subarray(from, to));

/** Tells the type from the first bytes. The extension is never trusted. */
export function sniff(b: Uint8Array): InputKind | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && ascii(b, 1, 4) === "PNG") return "png";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return "webp";
  if (ascii(b, 0, 4) === "GIF8") return "gif";
  if (ascii(b, 0, 2) === "BM" && b.length > 26) return "bmp";
  if (b[0] === 0 && b[1] === 0 && (b[2] === 1 || b[2] === 2) && b[3] === 0 && (b[4] ?? 0) > 0) return "ico";
  if (ascii(b, 0, 4) === "8BPS") return "psd";
  if (/^(FUJI|IIRO|IIRS|MMOR|IIU\0)/.test(ascii(b, 0, 4)) || (ascii(b, 0, 4) === "II*\0" && ascii(b, 8, 10) === "CR")) return "raw";
  const tiff = ascii(b, 0, 4);
  if (tiff === "II*\0" || tiff === "MM\0*") return "tiff";
  if ((b[0] === 0xff && b[1] === 0x0a) || ascii(b, 4, 8) === "JXL ") return "jxl";
  if (ascii(b, 4, 8) === "ftyp") {
    const size = Math.min(b.length, ((b[2] ?? 0) << 8) | (b[3] ?? 0) || 32);
    const brands = ascii(b, 8, Math.max(12, size));
    if (/crx /.test(brands)) return "raw";
    if (/avif|avis/.test(brands)) return "avif";
    if (/heic|heix|hevc|hevx|heim|heis|mif1|msf1/.test(brands)) return "heic";
    return null;
  }
  // A PDF may have some bytes before its header.
  const head = new TextDecoder("latin1").decode(b.subarray(0, 1024));
  if (head.includes("%PDF-")) return "pdf";
  if (/^(\ufeff|ï»¿)?\s*(<\?xml|<!--|<!doctype svg|<svg)/i.test(head)) {
    const text = new TextDecoder().decode(b);
    if (/<svg[\s>]/i.test(text)) return "svg";
  }
  return null;
}

export async function detect(file: Blob): Promise<InputKind> {
  if (file.size === 0) throw new AppError("empty");
  const bytes = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  const kind = sniff(bytes);
  if (kind === "tiff" && file instanceof File && RAW_NAME.test(file.name)) return "raw";
  if (kind) return kind;
  throw new AppError("unsupported");
}
