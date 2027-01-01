import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { isAmount, isUpiId, readCode, upiText, wifiText } from "../../src/lib/codes";
import { colorsOf, guessLanguage } from "../../src/engines/text/colors";
import { compareTexts } from "../../src/engines/text/compare";
import { languageOfFile } from "../../src/engines/text/languages";
import { piecesOf, type Ranges } from "../../src/engines/text/ranges";
import { rowsOf } from "../../src/engines/text/rows";
import { checkText, MAX_LINES, plainLines, readText } from "../../src/lib/textFile";

const marked = (text: string, ranges: Ranges) => text.split("\n").map((line, i) => piecesOf(line, i, null, ranges).filter(({ changed }) => changed).map((piece) => piece.text));

test("lines that were removed, added and changed are found", () => {
  const [before, after] = ["a\nlet size = 10;\nb\nold line\nc", "a\nlet size = 25;\nb\nc\nnew"];
  const found = compareTexts(before, after, false);
  expect([...found.left]).toEqual([0, 1, 2, 3, 4, -1]);
  expect([...found.right]).toEqual([0, 1, 2, -1, 3, 4]);
  expect([...found.same]).toEqual([1, 0, 1, 0, 1, 0]);
  expect([found.removed, found.added]).toEqual([2, 2]);
  expect(marked(before, found.leftChanges)[1]).toEqual(["10"]);
  expect(marked(after, found.rightChanges)[1]).toEqual(["25"]);
});

test("every line is shown exactly once, in its order, for any two texts", () => {
  let seed = 7;
  const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let round = 0; round < 200; round++) {
    const make = () => Array.from({ length: random(30) }, () => ["{", "}", "", "x = 1", "x = 2", "return x", "  return x"][random(7)]!).join("\n");
    const [before, after] = [make(), make()];
    for (const ignoreSpaces of [false, true]) {
      const found = compareTexts(before, after, ignoreSpaces);
      const [a, b] = [before.split("\n"), after.split("\n")];
      expect([...found.left].filter((line) => line >= 0)).toEqual(a.map((_, i) => i));
      expect([...found.right].filter((line) => line >= 0)).toEqual(b.map((_, i) => i));
      const plain = (line: string) => (ignoreSpaces ? line.replace(/\s/g, "") : line);
      found.same.forEach((same, i) => { if (same) expect(plain(a[found.left[i]!]!)).toBe(plain(b[found.right[i]!]!)); });
      const equal = found.same.reduce((sum, same) => sum + same, 0);
      expect([found.removed, found.added]).toEqual([a.length - equal, b.length - equal]);
    }
  }
});

test("spaces can be left out of the comparison", () => {
  expect(compareTexts("if (a) {\n  b();\n}", "if (a) {\n\tb( );\n}", true)).toMatchObject({ removed: 0, added: 0 });
  expect(compareTexts("if (a) {\n  b();\n}", "if (a) {\n\tb( );\n}", false)).toMatchObject({ removed: 1, added: 1 });
});

test("very long texts with many changes are still quick", () => {
  const line = (i: number) => `const value${i} = compute(${i * 31}, "name ${i % 97}");`;
  const before = Array.from({ length: 50_000 }, (_, i) => line(i));
  const after = before.map((text, i) => (i % 10 ? text : text.replace("compute", "derive")));
  const start = performance.now();
  expect(compareTexts(before.join("\n"), after.join("\n"), false)).toMatchObject({ removed: 5000, added: 5000 });
  const other = Array.from({ length: 50_000 }, (_, i) => `row ${i * 7 + 1}`);
  expect(compareTexts(before.join("\n"), other.join("\n"), false)).toMatchObject({ removed: 50_000, added: 50_000 });
  expect(performance.now() - start).toBeLessThan(20_000);
});

test("rows: long parts without a change are folded, and one column puts removed lines first", () => {
  const lines = Array.from({ length: 30 }, (_, i) => `line ${i}`);
  const found = compareTexts(lines.join("\n"), lines.with(15, "line x").with(16, "line y").join("\n"), false);
  const { rows, changes } = rowsOf(found, { oneColumn: true, onlyChanges: true, opened: new Set() });
  expect(rows[0]).toEqual({ fold: 0, count: 12 });
  expect(rows.slice(4, 8)).toEqual([{ left: 15, right: -1, same: false }, { left: 16, right: -1, same: false }, { left: -1, right: 15, same: false }, { left: -1, right: 16, same: false }]);
  expect(changes).toEqual([4]);
  expect(rows.at(-1)).toEqual({ fold: 20, count: 10 });
  expect(rowsOf(found, { oneColumn: false, onlyChanges: true, opened: new Set([0, 20]) }).rows).toHaveLength(30);
});

test("the colors of code cover the right words, and code never becomes HTML", () => {
  const text = 'const a = "<b>&amp;</b>"; // done\nreturn `x\ny`;';
  const colors = colorsOf(text, "javascript");
  const lines = text.split("\n").map((line, i) => piecesOf(line, i, colors, null));
  expect(lines.map((pieces) => pieces.map((piece) => piece.text).join(""))).toEqual(text.split("\n"));
  const colored = (kind: number) => lines.flat().filter(({ color }) => color === kind).map((piece) => piece.text);
  expect(colored(2)).toEqual(["const", "return"]);
  expect(colored(3)).toEqual(['"<b>&amp;</b>"', "`x", "y`"]);
  expect(colored(1)).toEqual(["// done"]);
});

test("the language is known by the file, or guessed from the text", () => {
  expect(["a.ts", "b.test.PY", "x.html", "Makefile", "a.zzz"].map(languageOfFile)).toEqual(["typescript", "python", "xml", null, null]);
  const samples = {
    javascript: 'import { readFile } from "node:fs/promises";\n\nexport async function load(path) {\n  const text = await readFile(path);\n  return JSON.parse(text);\n}\nconsole.log("Hello");',
    typescript: "export interface User {\n  name: string;\n  age?: number;\n}\nexport const greet = (user: User): string => `Hi ${user.name}`;",
    python: 'import os\n\ndef main(path):\n    for name in os.listdir(path):\n        if name.endswith(".txt"):\n            print(name)\n',
    java: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello");\n  }\n}',
    csharp: 'using System;\n\nnamespace App {\n  class Program {\n    static void Main() { Console.WriteLine("Hi"); }\n  }\n}',
    cpp: '#include <iostream>\n#include <vector>\nint main() {\n  std::vector<int> v{1, 2};\n  std::cout << v.size() << std::endl;\n}',
    c: '#include <stdio.h>\nint main(void) {\n  printf("%d\\n", 3);\n  return 0;\n}',
    go: 'package main\n\nimport "fmt"\n\nfunc main() {\n\tx := 3\n\tfmt.Println(x)\n}',
    rust: 'use std::fs;\nfn main() {\n    let mut n = 1;\n    n += 1;\n    println!("{}", n);\n}',
    kotlin: 'fun main() {\n  val name = "x"\n  println("Hello $name")\n}',
    php: '<?php\n$name = "x";\necho "Hello $name";\n',
    json: '{\n  "name": "x",\n  "size": 3,\n  "list": [1, 2]\n}',
    xml: '<!doctype html>\n<html lang="en">\n  <body>\n    <p class="a">Hi</p>\n  </body>\n</html>',
    sql: "SELECT name, count(*)\nFROM users\nWHERE age > 3\nGROUP BY name;",
    css: ".a {\n  color: red;\n  margin: 0 auto;\n}\n#b:hover { display: flex; }",
  };
  const calls = Array.from({ length: 20 }, (_, i) => `step(${i});`).join("\n");
  expect(guessLanguage(`function area(w, h) {\n  return w * h;\n}\n${calls}\nconst html = "<b>";`)).toBe("javascript");
  expect(guessLanguage("$main: red;\n.a {\n  color: $main;\n  &:hover { top: 0; }\n}")).toBe("scss");
  for (const [language, text] of Object.entries(samples)) expect(guessLanguage(text), language).toBe(language);
  expect(guessLanguage(readFileSync("src/lib/diff.ts", "utf8"))).toBe("typescript");
  expect(guessLanguage("Dear Sam,\nthank you for the letter.\nSee you soon.")).toBeNull();
});

test("only text files are read, in the common encodings", async () => {
  const utf16 = new Uint8Array([0xff, 0xfe, ...[..."hé"].flatMap((letter) => [letter.charCodeAt(0), 0])]);
  expect(await readText(new Blob([utf16]))).toBe("hé");
  expect(await readText(new Blob([new Uint8Array([0x63, 0x61, 0x66, 0xe9])]))).toBe("café");
  expect(await readText(new Blob(["\ufeffनमस्ते"]))).toBe("नमस्ते");
  await expect(readText(new Blob([new Uint8Array([0x89, 0x50, 0, 1])]))).rejects.toMatchObject({ code: "not-text" });
  expect(() => checkText("\n".repeat(MAX_LINES))).toThrow();
  expect(plainLines("a\r\nb\rc\n")).toBe("a\nb\nc\n");
});

test("Wi-Fi codes keep special characters", () => {
  const wifi = { name: 'Café; "Top", \\5G:', password: 'p;a,s"s\\w:rd', safety: "WPA", hidden: true } as const;
  expect(wifiText(wifi)).toBe('WIFI:T:WPA;S:Café\\; \\"Top\\"\\, \\\\5G\\:;P:p\\;a\\,s\\"s\\\\w\\:rd;H:true;;');
  expect(readCode(wifiText(wifi))).toEqual({ kind: "wifi", ...wifi });
  const open = { name: "Guest;P:x", password: "", safety: "nopass", hidden: false } as const;
  expect(readCode(wifiText({ ...open, password: "left over" }))).toEqual({ kind: "wifi", ...open });
});

test("UPI codes keep special characters", () => {
  const upi = { id: "ravi.k-1@okbank", name: "Ravi & Sons #1", amount: "99.50", note: "50% + tea = ₹ & more?" };
  const text = upiText(upi);
  expect(text).toBe("upi://pay?pa=ravi.k-1@okbank&pn=Ravi%20%26%20Sons%20%231&am=99.50&cu=INR&tn=50%25%20%2B%20tea%20%3D%20%E2%82%B9%20%26%20more%3F");
  expect(readCode(text)).toEqual({ kind: "upi", ...upi });
  expect(upiText({ id: "a1@b2k", name: "A", amount: "", note: "" })).toBe("upi://pay?pa=a1@b2k&pn=A&cu=INR");
  expect(["name@bank", "98765@upi"].every(isUpiId)).toBe(true);
  expect(["name", "a b@bank", "name@bank&am=1", "name@"].some(isUpiId)).toBe(false);
  expect(["1", "250", "99.5", "0.01"].every(isAmount)).toBe(true);
  expect(["0", "-1", "1,000", "1.234", "abc", "1e3"].some(isAmount)).toBe(false);
});

test("a scanned text is told apart, and shows the real website", () => {
  expect(readCode("https://bank.com@evil.example/login")).toEqual({ kind: "link", site: "evil.example" });
  expect(["mailto:a@b.c", "tel:+91", "SMSTO:1:x", "geo:1,2", "BEGIN:VCARD\n", "otpauth://totp/x", "javascript:alert(1)", "WIFI:broken"].map((text) => readCode(text).kind))
    .toEqual(["email", "phone", "message", "place", "contact", "login", "text", "text"]);
});
