import { strFromU8, unzipSync } from "fflate";
import { expect, test } from "vitest";
import { rawPreview } from "../../src/engines/image/raw";
import { csvOf, numberIn, tableOf } from "../../src/lib/table";
import { columnName, xlsxOf } from "../../src/lib/xlsx";

/** Words from lines of text, with letters of 6 by 10. Two spaces or more are room between columns. */
const wordsOf = (lines: string[]) => lines.flatMap((line, row) =>
  [...line.matchAll(/\S+/g)].map((match) => ({ text: match[0], x: match.index * 6, y: row * 16, width: match[0].length * 6, height: 10 })));

test("finds columns by the room between words", () => {
  expect(tableOf(wordsOf([
    "A heading over all of it",
    "Name          Price   Left",
    "Red apples     1.50     12",
    "Pears                    3",
  ]))).toEqual([
    ["A heading over all of it", "", ""],
    ["Name", "Price", "Left"],
    ["Red apples", "1.50", "12"],
    ["Pears", "", "3"],
  ]);
  expect(tableOf([])).toEqual([]);
});

test("knows numbers from things that only look like them", () => {
  expect(["1,234.50", "12,34,567", "-7", "(12)", "0.5", "0"].map(numberIn)).toEqual([1234.5, 1234567, -7, -12, 0.5, 0]);
  expect(["0042", "01/03/2026", "1,23", "12%", "", "1234567890123456"].map(numberIn)).toEqual([null, null, null, null, null, null]);
});

test("CSV keeps commas and quotes, and no cell can run as a formula", () => {
  expect(csvOf([["a,b", 'say "hi"', "=1+1", "-7"]])).toBe('"a,b","say ""hi""",\'=1+1,-7');
  const plain = ["-7", "-1,234.50", "+91 98765 43210", "-", "-5%", "-$20", "-5 kg", "a=b"];
  expect(csvOf(plain.map((cell) => [cell.replace(",", "")])).split("\r\n")).toEqual(plain.map((cell) => cell.replace(",", "")));
  for (const formula of ["+cmd|' /C calc'!A0", "-1+A1", "-SUM(A1:A9)", "@SUM(A1)", "\t=1"]) expect(csvOf([[formula]]).replace('"', "")[0], formula).toBe("'");
});

test("Excel files hold numbers as numbers and text as text", async () => {
  const files = unzipSync(new Uint8Array(await xlsxOf([{ name: "Page 1/2", rows: [["<b>", "0042", "1,234.50"]] }]).arrayBuffer()));
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]!);
  expect(sheet).toContain("&#60;b&#62;");
  expect(sheet).toContain(">0042</t>");
  expect(sheet).toContain('<c r="C1" s="2"><v>1234.5</v></c>');
  expect(strFromU8(files["xl/workbook.xml"]!)).toContain('name="Page 1 2"');
  expect([0, 25, 26, 701, 702].map(columnName)).toEqual(["A", "Z", "AA", "ZZ", "AAA"]);
});

test("every column gets a width, also those that begin on a later page", async () => {
  const files = unzipSync(new Uint8Array(await xlsxOf([{ name: "Table", rows: [["Heading"], ["a", "b", "a much longer text"]] }]).arrayBuffer()));
  expect(strFromU8(files["xl/worksheets/sheet1.xml"]!)).toContain('<col min="3" max="3" width="20"');
});

test("a RAW file without a picture inside says so", () => {
  expect(() => rawPreview(new Uint8Array(500).fill(0xff))).toThrow();
  expect(() => rawPreview(Uint8Array.from([0xff, 0xd8, 0xff]))).toThrow();
});
