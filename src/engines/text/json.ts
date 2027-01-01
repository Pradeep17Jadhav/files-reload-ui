/** What is wrong with a JSON text. */
export type JsonProblem = "ends" | "value" | "comma" | "last-comma" | "colon" | "key" | "quotes" | "comment" | "text" | "number" | "more" | "deep" | "large";

/** Tells where a text stops being JSON, both counted from 1. */
export class JsonError extends Error {
  readonly line: number;
  readonly column: number;
  constructor(readonly problem: JsonProblem, text: string, at: number) {
    super(problem);
    const before = text.slice(0, at);
    this.line = before.split("\n").length;
    this.column = at - before.lastIndexOf("\n");
  }
}

/** Deeper than this, neither people nor most programs follow. */
const DEEPEST = 1000;
/** Spaces can make a deep text far larger than it was. */
const LARGEST = 50_000_000;
const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const WORD = /true|false|null/y;
const ESCAPE = /\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})/y;

/**
 * Writes a JSON text again with other spaces. Numbers and texts stay exactly as they are, which `JSON.parse` would not
 * do: it changes long numbers, and drops a key that is there twice. Without `indent`, everything is on one line.
 */
export function formatJson(text: string, indent: string, sort: boolean): string {
  let at = 0;
  let size = 0;
  const fail = (problem: JsonProblem, place = at): never => { throw new JsonError(problem, text, place); };
  const count = (written: number) => { if ((size += written) > LARGEST) fail("large"); };
  const skip = () => {
    for (let code = text.charCodeAt(at); code === 32 || code === 10 || code === 13 || code === 9; code = text.charCodeAt(at)) at++;
    if (text[at] === "/" && (text[at + 1] === "/" || text[at + 1] === "*")) fail("comment");
  };
  const match = (pattern: RegExp): string | null => {
    pattern.lastIndex = at;
    const found = pattern.exec(text)?.[0] ?? null;
    if (found) at += found.length;
    return found;
  };
  const quoted = (): string => {
    const start = at++;
    for (;;) {
      const code = text.charCodeAt(at);
      if (code === 34) break;
      if (at >= text.length) fail("ends", text.length);
      if (code < 32) fail("text");
      if (code === 92) { if (!match(ESCAPE)) fail("text"); } else at++;
    }
    at++;
    return text.slice(start, at);
  };
  const list = (close: string, depth: number, item: (depth: number) => readonly [key: string, text: string]): string => {
    const open = text[at++]!;
    if (depth >= DEEPEST) fail("deep");
    const items: (readonly [string, string])[] = [];
    skip();
    while (text[at] !== close) {
      if (items.length) {
        if (at >= text.length) fail("ends");
        if (text[at] !== ",") fail("comma");
        const comma = at++;
        skip();
        if (text[at] === close) fail("last-comma", comma);
      }
      items.push(item(depth + 1));
      count(indent.length * (depth + 1) + 2);
      skip();
    }
    at++;
    if (!items.length) return open + close;
    if (sort && close === "}") items.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const lines = items.map(([, line]) => line);
    if (!indent) return `${open}${lines.join(",")}${close}`;
    const inside = `\n${indent.repeat(depth + 1)}`;
    return `${open}${inside}${lines.join(`,${inside}`)}\n${indent.repeat(depth)}${close}`;
  };
  const value = (depth: number): string => {
    skip();
    const letter = text[at];
    if (letter === undefined) fail("ends");
    if (letter === "{") {
      return list("}", depth, (inner) => {
        if (at >= text.length) fail("ends");
        if (text[at] !== '"') fail(/[\w$'“”‘’]/.test(text[at]!) ? "quotes" : "key");
        const key = quoted();
        skip();
        if (at >= text.length) fail("ends");
        if (text[at] !== ":") fail("colon");
        at++;
        return [key, `${key}:${indent ? " " : ""}${value(inner)}`];
      });
    }
    if (letter === "[") return list("]", depth, (inner) => ["", value(inner)]);
    const start = at;
    const plain = letter === '"' ? quoted() : match(NUMBER) ?? match(WORD) ?? fail(/['“”‘’]/.test(letter!) ? "quotes" : "value");
    // Such as 007, 1.2.3 or nullable.
    if (/[\w.+]/.test(text[at] ?? "") && letter !== '"') fail(/[-\d]/.test(letter!) ? "number" : "value", start);
    count(plain.length);
    return plain;
  };
  if (text.charCodeAt(0) === 0xfeff) at = 1;
  const written = value(0);
  skip();
  if (at < text.length) fail("more");
  return written;
}
