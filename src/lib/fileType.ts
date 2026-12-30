import { AppError } from "./errors";

export type ImageKind = "jpg" | "png" | "webp" | "avif" | "gif" | "bmp" | "ico" | "tiff" | "heic" | "svg" | "jxl";
export type FileKind = ImageKind | "pdf";

/** What tools say they take. */
export type FileGroup = "pdf" | "image";
export const groupOf = (kind: FileKind): FileGroup => (kind === "pdf" ? "pdf" : "image");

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
};

/** Values for the `accept` attribute. Extensions matter: many systems do not know the newer types. */
export const ACCEPT: Record<FileGroup, string> = {
  pdf: "application/pdf,.pdf",
  image: "image/*,.jpg,.jpeg,.jfif,.png,.webp,.avif,.gif,.bmp,.ico,.tif,.tiff,.heic,.heif,.svg,.jxl",
};

const ascii = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.subarray(from, to));

/** Tells the type from the first bytes. The extension is never trusted. */
export function sniff(b: Uint8Array): FileKind | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && ascii(b, 1, 4) === "PNG") return "png";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return "webp";
  if (ascii(b, 0, 4) === "GIF8") return "gif";
  if (ascii(b, 0, 2) === "BM" && b.length > 26) return "bmp";
  if (b[0] === 0 && b[1] === 0 && (b[2] === 1 || b[2] === 2) && b[3] === 0 && (b[4] ?? 0) > 0) return "ico";
  const tiff = ascii(b, 0, 4);
  if (tiff === "II*\0" || tiff === "MM\0*") return "tiff";
  if ((b[0] === 0xff && b[1] === 0x0a) || ascii(b, 4, 8) === "JXL ") return "jxl";
  if (ascii(b, 4, 8) === "ftyp") {
    const size = Math.min(b.length, ((b[2] ?? 0) << 8) | (b[3] ?? 0) || 32);
    const brands = ascii(b, 8, Math.max(12, size));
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

export async function detect(file: Blob): Promise<FileKind> {
  if (file.size === 0) throw new AppError("empty");
  const bytes = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  const kind = sniff(bytes);
  if (kind) return kind;
  throw new AppError("unsupported");
}
