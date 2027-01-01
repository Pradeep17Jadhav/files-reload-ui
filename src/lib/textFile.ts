import { AppError } from "./errors";

/** What one text can have at most, so that the page stays quick. */
export const MAX_LETTERS = 5_000_000;
export const MAX_LINES = 200_000;

/** Every line ending as one letter, which is also how text fields keep them. */
export const plainLines = (text: string): string => text.replace(/\r\n?/g, "\n");

export function checkText(text: string): void {
  let lines = 1;
  for (let at = text.indexOf("\n"); at >= 0; at = text.indexOf("\n", at + 1)) lines++;
  if (text.length > MAX_LETTERS || lines > MAX_LINES) throw new AppError("long-text");
}

/** Reads a file as text. One that is something else, such as a picture, is turned away. */
export async function readText(file: Blob): Promise<string> {
  // Each letter takes four bytes at most.
  if (file.size > MAX_LETTERS * 4) throw new AppError("long-text");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const wide = bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le" : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be" : null;
  if (!wide && bytes.subarray(0, 8000).includes(0)) throw new AppError("not-text");
  let text: string;
  try {
    text = new TextDecoder(wide ?? "utf-8", { fatal: !wide }).decode(bytes);
  } catch {
    // Older programs on Windows.
    text = new TextDecoder("windows-1252").decode(bytes);
  }
  checkText(text);
  return text;
}
