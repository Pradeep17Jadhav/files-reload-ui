/** Bytes as Base64, and back. `safe` is the kind for addresses and file names, with - and _ and without = at the end. */
export function toBase64(bytes: Uint8Array, safe = false): string {
  let letters = "";
  // So many at a time, since a function can only be called with so many values. Three bytes become four letters.
  for (let at = 0; at < bytes.length; at += 24_576) letters += btoa(String.fromCharCode(...bytes.subarray(at, at + 24_576)));
  return safe ? letters.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : letters;
}

/** The first letter that does not belong in Base64, or that it ends too early. */
export class Base64Error extends Error {
  constructor(readonly letter: string | null) { super("base64"); }
}

/** Reads both kinds, with or without line breaks, = at the end, and the start of a data address. */
export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const plain = text.replace(/^\s*data:[^,]{0,200};base64,/i, "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/").replace(/={1,2}$/, "");
  const wrong = /[^A-Za-z0-9+/]/u.exec(plain);
  if (wrong) throw new Base64Error(wrong[0]);
  if (plain.length % 4 === 1) throw new Base64Error(null);
  const bytes = new Uint8Array(Math.floor((plain.length * 3) / 4));
  for (let at = 0, to = 0; at < plain.length; at += 32_768) {
    const part = atob(plain.slice(at, at + 32_768));
    for (let i = 0; i < part.length; i++) bytes[to++] = part.charCodeAt(i);
  }
  return bytes;
}

/** The bytes as text, or `null` when they are something else. */
export function textOf(bytes: Uint8Array): string | null {
  try {
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    // eslint-disable-next-line no-control-regex
    return /[\0-\x08\x0e-\x1a\x1c-\x1f]/.test(text) ? null : text;
  } catch {
    return null;
  }
}
