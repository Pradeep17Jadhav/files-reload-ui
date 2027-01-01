import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import dart from "highlight.js/lib/languages/dart";
import go from "highlight.js/lib/languages/go";
import ini from "highlight.js/lib/languages/ini";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import kotlin from "highlight.js/lib/languages/kotlin";
import markdown from "highlight.js/lib/languages/markdown";
import php from "highlight.js/lib/languages/php";
import powershell from "highlight.js/lib/languages/powershell";
import python from "highlight.js/lib/languages/python";
import ruby from "highlight.js/lib/languages/ruby";
import rust from "highlight.js/lib/languages/rust";
import scss from "highlight.js/lib/languages/scss";
import sql from "highlight.js/lib/languages/sql";
import swift from "highlight.js/lib/languages/swift";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import { LANGUAGES, type CodeLanguage } from "./languages";
import { RangeWriter, type Ranges } from "./ranges";

const GRAMMARS = {
  bash, c, cpp, csharp, css, dart, go, ini, java, javascript, json, kotlin, markdown, php, powershell, python, ruby, rust, scss, sql, swift, typescript, xml, yaml,
} satisfies Record<CodeLanguage, unknown>;
for (const id of Object.keys(LANGUAGES) as CodeLanguage[]) hljs.registerLanguage(id, GRAMMARS[id]);

/** The few looks that code has here, by their number, and the names that highlight.js has for them. */
const SYNTAX: readonly string[] = [
  "subst",
  "comment quote",
  "keyword selector-tag name section",
  "string regexp link symbol code",
  "number literal bullet",
  "title",
  "type built_in selector-class selector-id selector-pseudo selector-attr",
  "attr attribute property variable template-variable",
  "meta",
];
const KINDS = new Map<string, number>(SYNTAX.flatMap((names, kind) => names.split(" ").map((name) => [`hljs-${name}`, kind] as const)));
const LETTERS: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'" };

/** So much of a text is enough to guess its language. */
const SAMPLE = 4000;
/** A guess with fewer signs than this is no better than none. */
const SURE = 6;
/** Repeated words can bring highlight.js to any number, so they only count up to here. */
const MOST = 10;
const SCRIPT = /\b(?:const|let) [\w{[][^:\n]* = |=>|\bfunction\b[^\n]*\(|\bconsole\.|===|^import [^\n]* from ["']|\brequire\(/gm;
const STYLE = /^\s*[a-z-]+: [^;{}\n]+;$/gm;
/** highlight.js counts words that many languages share. These are signs of only one, and count more. */
const SIGNS: Partial<Record<CodeLanguage, readonly RegExp[]>> = {
  javascript: [SCRIPT],
  typescript: [SCRIPT, /^\s*(?:export )?(?:interface \w+|type \w+ = )|\w\??: (?:string|number|boolean|void|unknown)\b/gm],
  css: [STYLE],
  scss: [STYLE, /^\s*(?:\$[\w-]+: |@(?:mixin|include|use) |&[:.-])/gm],
  python: [/^\s*(?:def \w+\(|from [\w.]+ import |elif |class \w+[^\n{]*:$|(?:if|for|while|with|try)\b[^\n{]*:$)/gm],
  java: [/\bpublic (?:static|final|class|void)\b|\bSystem\.out\b|^import java/gm],
  csharp: [/^using [\w.]+;|^\s*namespace [\w.]+|\bConsole\.\w|\{ get;/gm],
  cpp: [/\bstd::|^#include <\w+>|^using namespace /gm],
  c: [/^#include <\w+\.h>|\b(?:printf|malloc|sizeof)\(/gm],
  go: [/^package \w+$|^func |\s:= /gm],
  rust: [/\bfn \w+|\blet mut |\w!\(|^use \w+::|^impl\b/gm],
  kotlin: [/\bfun \w+\(|\bval \w+/gm],
  swift: [/\bfunc \w+\([^\n]*\{$|\b(?:guard|if) let |^import (?:Foundation|SwiftUI|UIKit)$/gm],
  php: [/<\?php|\$\w+ = |\$this->/gm],
  json: [/^\s*"[^"\n]*"\s*:/gm],
  xml: [/^\s*<[!?/]?[a-z][^\n]*>/gim],
  sql: [/^\s*(?:select|insert into|create table|update|delete from|where|from|join)\b/gim],
};

export function guessLanguage(text: string): CodeLanguage | null {
  const sample = text.slice(0, SAMPLE);
  let [best, most]: [CodeLanguage | null, number] = [null, SURE - 1];
  for (const id of Object.keys(LANGUAGES) as CodeLanguage[]) {
    const signs = (SIGNS[id] ?? []).reduce((sum, sign) => sum + (sample.match(sign)?.length ?? 0), 0);
    const { relevance, illegal } = hljs.highlight(sample, { language: id });
    const score = illegal ? 0 : Math.min(relevance, MOST) + signs * 5;
    if (score > most) [best, most] = [id, score];
  }
  return best;
}

/** The colors of each line. Only numbers leave this function, so nothing in the code can ever become part of the page. */
export function colorsOf(text: string, language: CodeLanguage): Ranges {
  const { value } = hljs.highlight(text, { language, ignoreIllegals: true });
  const writer = new RangeWriter();
  const open: number[] = [0];
  let [line, place] = [0, 0];
  for (const [part, names] of value.matchAll(/<span class="([^"]*)">|<\/span>|[^<]+/g)) {
    if (names !== undefined) open.push(KINDS.get(names.split(" ")[0]!) ?? open.at(-1)!);
    else if (part === "</span>") open.pop();
    else {
      part.replace(/&(?:amp|lt|gt|quot|#x27);/g, (letter) => LETTERS[letter]!).split("\n").forEach((words, i) => {
        if (i) {
          writer.goTo(++line);
          place = 0;
        }
        if (open.at(-1)) writer.add(place, place + words.length, open.at(-1));
        place += words.length;
      });
    }
  }
  return writer.finish(line + 1);
}
