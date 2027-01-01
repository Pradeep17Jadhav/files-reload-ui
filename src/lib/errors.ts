/** Everything that can go wrong in a way we can explain. The words are in text/en.ts. */
export type ErrorCode =
  | "protected"
  | "wrong-password"
  | "not-protected"
  | "damaged"
  | "unsupported"
  | "empty"
  | "too-large"
  | "memory"
  | "no-pages"
  | "no-text"
  | "no-pictures"
  | "only-small-pictures"
  | "no-raw-preview"
  | "odd-psd"
  | "cant-write"
  | "cant-fit"
  | "no-sound"
  | "no-video"
  | "odd-video"
  | "large-video"
  | "long-video"
  | "no-microphone"
  | "no-sound-start"
  | "old-browser"
  | "not-text"
  | "long-text"
  | "too-slow"
  | "large-file"
  | "internal";

export class AppError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode) {
    super(code);
    this.name = "AppError";
    this.code = code;
  }
}

const MEMORY = /out of memory|allocation failed|enlarge memory|memory access|\boom\b|array length|unreachable/i;

/** Turns anything thrown into a code. The original message is dropped, since it may name a file. */
export function errorCode(error: unknown): ErrorCode {
  if (error instanceof AppError) return error.code;
  if (error instanceof Error && MEMORY.test(error.message)) return "memory";
  // Safari before 16.4, for one. Without this, nothing can be drawn away from the page itself.
  if (typeof OffscreenCanvas === "undefined") return "old-browser";
  return "internal";
}

export const isAbort = (error: unknown): boolean =>
  error instanceof DOMException && error.name === "AbortError";
