import type { Comparison } from "../engines/text/compare";
import type { CodeLanguage } from "../engines/text/languages";
import type { Ranges } from "../engines/text/ranges";
import { WorkerPool, type RunOptions } from "./pool";
import type { Hashes } from "../engines/text/hash";
import type { Matches } from "../engines/text/regex";
import { AppError } from "../lib/errors";
import type { Decoded, LongText, TextJobs, Written } from "./text.worker";

/** The way from the page to the work on texts. The changes and the colors are looked for at the same time. */
const worker = () => new Worker(new URL("./text.worker.ts", import.meta.url), { type: "module", name: "text" });
const pool = new WorkerPool<TextJobs>(worker, () => 2);
/** Alone, since its worker is ended when a pattern takes too long. */
const patterns = new WorkerPool<TextJobs>(worker, () => 1);

export const compareTexts = (before: string, after: string, ignoreSpaces: boolean, run: RunOptions): Promise<Comparison> => pool.run("compare", { before, after, ignoreSpaces }, run);
export const colorTexts = (texts: string[], language: CodeLanguage | null, run: RunOptions): Promise<{ language: CodeLanguage | null; colors: Ranges[] | null }> => pool.run("color", { texts, language }, run);
export const writeJson = (text: string, indent: string, sort: boolean, run: RunOptions): Promise<Written> => pool.run("json", { text, indent, sort }, run);
export const encodeFile = (file: Blob, safe: boolean, address: string | null, run: RunOptions): Promise<LongText> => pool.run("encode", { file, safe, address }, run);
export const decodeText = (text: string, run: RunOptions): Promise<Decoded> => pool.run("decode", { text }, run);
export const hashFile = (file: Blob, run: RunOptions): Promise<Hashes> => pool.run("hash", { file }, run);

/** Some patterns would take longer than anybody lives, so each gets only this long, in milliseconds. */
const PATIENCE = 2000;
export async function matchText(pattern: string, flags: string, text: string, replacement: string | null, { signal }: RunOptions): Promise<Matches | { invalid: string }> {
  await patterns.run("ready", null, { signal });
  const late = new AbortController();
  const stop = () => late.abort();
  const timer = setTimeout(stop, PATIENCE);
  signal?.addEventListener("abort", stop);
  try {
    return await patterns.run("match", { pattern, flags, text, replacement }, { signal: late.signal });
  } catch (error) {
    throw late.signal.aborted && !signal?.aborted ? new AppError("too-slow") : error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
