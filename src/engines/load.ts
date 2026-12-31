import { AppError } from "../lib/errors";

/** Starts something once, such as an engine, and shares it. After a failure, such as a lost connection, the next call starts it again. */
export function once<T>(start: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | undefined;
  return () => (running ??= start().catch((error: unknown) => {
    running = undefined;
    throw error;
  }));
}

/** A file that belongs to an engine, from this site. */
export async function loadFile(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new AppError("internal");
  return response.arrayBuffer();
}
