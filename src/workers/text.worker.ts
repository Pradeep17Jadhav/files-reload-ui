import { compareTexts } from "../engines/text/compare";
import type { CodeLanguage } from "../engines/text/languages";
import { Base64Error, fromBase64, textOf, toBase64 } from "../engines/text/base64";
import { formatJson, JsonError, type JsonProblem } from "../engines/text/json";
import type { Ranges } from "../engines/text/ranges";
import { findMatches, type Matches } from "../engines/text/regex";
import { detect } from "../lib/fileType";
import { serve } from "./serve";

/** What of a long result goes to the page to be shown. */
const SHOWN = 100_000;
/** A piece of a result that can be far too long to show, with all of it to save. */
export interface LongText {
  start: string;
  letters: number;
  blob: Blob;
}
export type Written = LongText | { problem: JsonProblem; line: number; column: number };
export type Decoded = { text: LongText | null; file: Blob; kind: string } | { wrong: string | null };

function longText(parts: string[]): LongText {
  const letters = parts.reduce((sum, { length }) => sum + length, 0);
  let start = "";
  for (let i = 0; i < parts.length && start.length < SHOWN; i++) start += parts[i]!.slice(0, SHOWN - start.length);
  return { start, letters, blob: new Blob(parts, { type: "text/plain" }) };
}

const buffers = ({ lines, parts }: Ranges): Transferable[] => [lines.buffer, parts.buffer];

const jobs = serve({
  compare: async ({ before, after, ignoreSpaces }: { before: string; after: string; ignoreSpaces: boolean }, { transfer }) => {
    const found = compareTexts(before, after, ignoreSpaces);
    transfer([found.left.buffer, found.right.buffer, found.same.buffer, ...buffers(found.leftChanges), ...buffers(found.rightChanges)]);
    return found;
  },
  /** Without a language, it is guessed from the last text, and then used for all of them. */
  color: async ({ texts, language }: { texts: string[]; language: CodeLanguage | null }, { transfer }) => {
    const { colorsOf, guessLanguage } = await import("../engines/text/colors");
    const chosen = language ?? guessLanguage(texts.at(-1)!);
    const colors = chosen ? texts.map((text) => colorsOf(text, chosen)) : null;
    if (colors) transfer(colors.flatMap(buffers));
    return { language: chosen, colors };
  },
  json: async ({ text, indent, sort }: { text: string; indent: string; sort: boolean }): Promise<Written> => {
    try {
      return longText([formatJson(text, indent, sort)]);
    } catch (error) {
      if (error instanceof JsonError) return { problem: error.problem, line: error.line, column: error.column };
      throw error;
    }
  },
  encode: async ({ file, safe, address }: { file: Blob; safe: boolean; address: string | null }, { progress }): Promise<LongText> => {
    const parts = address === null ? [] : [`data:${address};base64,`];
    // Divisible by three, so that the pieces can stand behind each other.
    const size = 3_000_000;
    for (let at = 0; at < file.size; at += size) {
      parts.push(toBase64(new Uint8Array(await file.slice(at, at + size).arrayBuffer()), safe));
      progress(Math.min(1, (at + size) / file.size));
    }
    return longText(parts);
  },
  decode: async ({ text }: { text: string }): Promise<Decoded> => {
    try {
      const bytes = fromBase64(text);
      const words = textOf(bytes);
      const file = new Blob([bytes]);
      return { text: words === null ? null : longText([words]), file, kind: words === null ? await detect(file).catch(() => "bin") : "txt" };
    } catch (error) {
      if (error instanceof Base64Error) return { wrong: error.letter };
      throw error;
    }
  },
  hash: async ({ file }: { file: Blob }, { progress }) => (await import("../engines/text/hash")).hashesOf(file, progress),
  /** Answers once the worker is there, so that loading it does not count as time of the work. */
  ready: async (_: null) => true,
  match: async ({ pattern, flags, text, replacement }: { pattern: string; flags: string; text: string; replacement: string | null }): Promise<Matches | { invalid: string }> => {
    let made: RegExp;
    try {
      made = new RegExp(pattern, flags);
    } catch (error) {
      // Only the browser knows what is wrong, and says it after the pattern.
      return { invalid: (error as Error).message.split(": ").at(-1)! };
    }
    return findMatches(made, text, replacement);
  },
});
export type TextJobs = typeof jobs;
