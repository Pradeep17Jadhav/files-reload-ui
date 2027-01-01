import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { Base64Error, fromBase64, textOf, toBase64 } from "../../src/engines/text/base64";
import { hashesOf } from "../../src/engines/text/hash";
import { formatJson, JsonError } from "../../src/engines/text/json";
import { readToken } from "../../src/engines/text/jwt";
import { findMatches } from "../../src/engines/text/regex";
import { bitsOf, LETTERS, lettersOf, makePassword, randomBelow } from "../../src/lib/passwords";

const wrong = (text: string) => {
  try { formatJson(text, "  ", false); } catch (error) { if (error instanceof JsonError) return [error.problem, error.line, error.column]; throw error; }
  return null;
};

test("JSON is written again with other spaces, and nothing else changes", () => {
  // JSON.parse would make 12345678901234567000, 1.5 and one key out of these.
  const text = '{"id":12345678901234567890,"price":1.50,"a":1,"a":2,"text":"\\u20b9 \\"x\\" {,}","none":[],"list":[true,null,{}]}';
  expect(formatJson(text, "  ", false)).toBe(`{
  "id": 12345678901234567890,
  "price": 1.50,
  "a": 1,
  "a": 2,
  "text": "\\u20b9 \\"x\\" {,}",
  "none": [],
  "list": [
    true,
    null,
    {}
  ]
}`);
  expect(formatJson(formatJson(text, "\t", false), "", false)).toBe(text);
  expect(formatJson('{"b":{"d":1,"c":2},"a":[3,1]}', "", true)).toBe('{"a":[3,1],"b":{"c":2,"d":1}}');
  expect(formatJson(" \ufeff".trim() + " -1.5e+3 ", "  ", false)).toBe("-1.5e+3");
});

test("the same texts are JSON as for the browser", () => {
  const texts = ["", " ", "1", "01", "-", "-0", "1.", ".5", "1e5", "+1", "nul", "nullx", "true false", '"a', '"a\nb"', '"\\x"', '"\\u12g4"', "[", "[1", "[1,]", "[,1]", "[1 2]", "{", '{"a"', '{"a":', '{"a":1', '{"a":1,}', "{a:1}", "{'a':1}", '{"a" 1}', '{"a":1 "b":2}', "{1:2}", "]", "// x\n1", "1 // x", '[1]]', "NaN", "“a”", '{"a":[{"b":[]}]}', '"\u2028"', "1\u00a0"];
  for (const text of texts) {
    let valid = true;
    try { JSON.parse(text); } catch { valid = false; }
    expect([text, wrong(text) === null]).toEqual([text, valid]);
    if (valid) expect(JSON.parse(formatJson(text, "  ", false))).toEqual(JSON.parse(text));
  }
});

test("a mistake in JSON is found at its place", () => {
  expect(wrong('{\n  "a": 1,\n  "b": 2,\n}')).toEqual(["last-comma", 3, 9]);
  expect(wrong('{"a": 1\n"b": 2}')).toEqual(["comma", 2, 1]);
  expect(wrong("{'a': 1}")).toEqual(["quotes", 1, 2]);
  expect(wrong('{"a": [1, 2}')).toEqual(["comma", 1, 12]);
  expect(wrong('{"a": 007}')).toEqual(["number", 1, 7]);
  expect(wrong('[1] x')).toEqual(["more", 1, 5]);
  expect(wrong("[".repeat(5000))?.[0]).toBe("deep");
});

test("a long JSON takes little time", () => {
  const text = JSON.stringify(Array.from({ length: 60_000 }, (_, i) => ({ id: i, name: `name ${i}`, tags: ["a", "b"], deep: { x: i / 3 } })));
  const start = performance.now();
  expect(JSON.parse(formatJson(text, "  ", true))).toHaveLength(60_000);
  expect(performance.now() - start).toBeLessThan(5000);
});

test("Base64 is the same as elsewhere, in both directions", () => {
  for (const size of [0, 1, 2, 3, 1000, 24_576, 24_577, 100_001]) {
    const bytes = Uint8Array.from({ length: size }, (_, i) => (i * 167) % 256);
    expect(toBase64(bytes)).toBe(Buffer.from(bytes).toString("base64"));
    expect(toBase64(bytes, true)).toBe(Buffer.from(bytes).toString("base64url"));
    expect(Buffer.from(fromBase64(toBase64(bytes, true))).equals(Buffer.from(bytes))).toBe(true);
  }
  expect(textOf(fromBase64(" data:text/plain;base64,4KSo4KSu\n4KS44KWN4KSk4KWH "))).toBe("नमस्ते");
  expect(textOf(Uint8Array.of(0xff, 0xd8))).toBeNull();
  expect(textOf(Uint8Array.of(65, 0))).toBeNull();
  for (const [text, letter] of [["ab*d", "*"], ["a", null], ["नम", "न"], ["ab=cd", "="]] as const) {
    try { fromBase64(text); expect.unreachable(); } catch (error) { expect((error as Base64Error).letter).toBe(letter); }
  }
});

test("a token is read, and what is none is told apart", () => {
  const make = (...parts: unknown[]) => parts.map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
  const token = readToken(`Bearer ${make({ alg: "RS256" }, { name: "आशा", exp: 1900000000, iat: "x" })}.c2ln`)!;
  expect(token).toMatchObject({ algorithm: "RS256", times: { exp: 1900000000 } });
  expect(JSON.parse(token.payload!)).toMatchObject({ name: "आशा" });
  expect(token.times.iat).toBeUndefined();
  expect(readToken(`${make({ alg: "RSA-OAEP" })}.a.b.c.d`)).toMatchObject({ payload: null });
  expect(readToken(`${make({ alg: "none" }, {})}.`)).toMatchObject({ algorithm: "none" });
  for (const text of ["", "a.b.c", "abc", "https://a.b.c", `${make({ alg: "x" }, null)}.x`]) expect(readToken(text)).toBeNull();
});

test("hashes are the same as elsewhere, also over the edge of a piece", async () => {
  for (const size of [0, 3, 4_000_000, 4_000_001]) {
    const bytes = new Uint8Array(size).fill(97);
    const hashes = await hashesOf(new Blob([bytes]), () => {});
    for (const [name, hash] of Object.entries(hashes)) expect(hash).toBe(createHash(name.replace("-", "").toLowerCase()).update(bytes).digest("hex"));
  }
});

test("matches have their line and their groups, and empty ones come to an end", () => {
  const found = findMatches(/(?<user>\w+)@([a-z]+)(\.in)?/g, "x\na@b\n\nc@d.in", "<$1>");
  expect(found).toMatchObject({ count: 2, more: false, replaced: "x\n<a>\n\n<c>" });
  expect(found.first.map(({ line }) => line)).toEqual([2, 4]);
  expect(found.first[0]!.groups).toEqual([{ name: "user", text: "a" }, { name: "2", text: "b" }, { name: "3", text: null }]);
  expect(findMatches(/a/, "aaa", null).count).toBe(1);
  expect(findMatches(/x*/g, "abc", null).count).toBe(4);
  expect(findMatches(/[(](?:a)\((b)/g, "(a(b", null).first[0]!.groups).toEqual([{ name: "1", text: "b" }]);
  expect(findMatches(/a/g, "a".repeat(100_001), null)).toMatchObject({ count: 100_000, more: true });
});

test("passwords have every chosen kind, and all letters are about as likely", () => {
  const sets = lettersOf(["upper", "lower", "digits", "symbols"], false);
  for (let i = 0; i < 300; i++) {
    const password = makePassword(8, sets);
    expect(password).toHaveLength(8);
    for (const set of sets) expect([...password].some((letter) => set.includes(letter))).toBe(true);
  }
  expect(Array.from({ length: 200 }, () => makePassword(20, lettersOf(["upper", "lower", "digits"], true))).join("")).not.toMatch(/[Il1|O0o]/);
  expect(makePassword(4, [])).toBe("");
  const counts = new Array<number>(10).fill(0);
  for (let i = 0; i < 20_000; i++) counts[randomBelow(10)]!++;
  // About 2000 each. That one of them is this far away happens less than once in a billion times.
  for (const count of counts) expect(Math.abs(count - 2000)).toBeLessThan(300);
  expect(bitsOf(20, [LETTERS.lower])).toBe(94);
});
