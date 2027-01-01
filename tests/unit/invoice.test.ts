import { expect, test } from "vitest";
import { isGstin, stateOf, sumsOf, type Invoice, type InvoiceLine } from "../../src/lib/invoice";
import { inWords, parseNumber, plainNumber, rupees } from "../../src/lib/rupees";
import { TOOL } from "../../src/text/tools";

const party = { name: "A", address: "", gstin: "", contact: "" };
const line = (quantity: string, price: string, rate = "18", discount = ""): InvoiceLine => ({ text: "x", code: "", unit: "", quantity, price, rate, discount });
const make = (lines: InvoiceLine[], more: Partial<Invoice> = {}): Invoice => ({
  kind: "tax", withTax: false, number: "1", date: null, due: null, seller: { ...party, state: "27" }, buyer: { ...party, state: "27" }, delivery: "", place: "", reverse: false, round: true, lines, method: "", payment: "", notes: "", copy: "", ...more,
});

test("amounts are read and written without losing anything", () => {
  expect(parseNumber("1,250.5", 2)).toBe(125050n);
  expect(parseNumber("₹ 12,34,567", 2)).toBe(123456700n);
  expect(parseNumber(".5", 3)).toBe(500n);
  for (const text of ["", ".", "1.234", "-5", "1e3", "abc", "1.2.3", "99999999999999"]) expect(parseNumber(text, 2)).toBeNull();
  expect([0n, 5n, 99999n, 100000n, 1234567890n, -150n].map(rupees)).toEqual(["0.00", "0.05", "999.99", "1,000.00", "1,23,45,678.90", "-1.50"]);
  expect([plainNumber(18000n, 3), plainNumber(2500n, 3), plainNumber(0n, 3), plainNumber(100000n, 3), plainNumber(1250n, 4)]).toEqual(["18", "2.5", "0", "100", "0.125"]);
  const { numbers } = TOOL.invoice.words;
  expect([0n, 21n, 100n, 1234567n, 2_00_00_00_000n, 10_00_001n].map((n) => inWords(n, numbers))).toEqual([
    "zero", "twenty-one", "one hundred", "twelve lakh thirty-four thousand five hundred sixty-seven", "two hundred crore", "ten lakh one",
  ]);
});

test("within a state the tax has two halves, and between states it is one", () => {
  const within = sumsOf(make([line("3", "99.99"), line("1.5", "1000", "5", "10")]));
  // 299.97 and 1350.00. Half of 18% of the first is 26.9973.
  expect(within).toMatchObject({ within: true, before: 179997n, discount: 15000n, taxable: 164997n, tax: 2700n * 2n + 3375n * 2n, rounding: -47n, total: 177100n });
  expect(within.byRate).toEqual([{ rate: 5000n, taxable: 135000n, half: 3375n, tax: 6750n }, { rate: 18000n, taxable: 29997n, half: 2700n, tax: 5400n }]);
  const between = sumsOf(make([line("3", "99.99")], { place: "29" }));
  expect(between).toMatchObject({ within: false, tax: 5399n, total: 35400n, rounding: 35400n - 29997n - 5399n });
  expect(sumsOf(make([line("1", "100")], { place: "04", seller: { ...party, state: "04" } })).union).toBe(true);
});

test("half a rupee goes up, and the total does not have to be rounded", () => {
  expect(sumsOf(make([line("1", "100.50", "0")])).total).toBe(10100n);
  expect(sumsOf(make([line("1", "100.49", "0")])).total).toBe(10000n);
  expect(sumsOf(make([line("1", "100.49", "0")], { round: false }))).toMatchObject({ total: 10049n, rounding: 0n });
});

test("no tax where there is none, and none in the total where the customer pays it", () => {
  for (const kind of ["plain", "supply", "receipt"] as const) expect(sumsOf(make([line("1", "100")], { kind }))).toMatchObject({ tax: 0n, total: 10000n, byRate: [] });
  expect(sumsOf(make([line("1", "100")], { kind: "receipt", withTax: true }))).toMatchObject({ tax: 1800n, total: 11800n });
  expect(sumsOf(make([line("1", "100")], { reverse: true }))).toMatchObject({ tax: 1800n, total: 10000n });
});

test("what is shown always adds up, for many amounts", () => {
  let seed = 11;
  const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let round = 0; round < 300; round++) {
    const lines = Array.from({ length: 1 + random(8) }, () => line(`${random(50)}.${random(999)}`, `${random(99999)}.${random(99)}`, ["0", "0.25", "3", "5", "18", "40"][random(6)], `${random(100)}`));
    const sums = sumsOf(make(lines, { place: random(2) ? "27" : "29" }));
    expect(sums.taxable + sums.tax + sums.rounding).toBe(sums.total);
    expect(sums.before - sums.discount).toBe(sums.taxable);
    expect(sums.byRate.reduce((sum, { tax }) => sum + tax, 0n)).toBe(sums.tax);
    expect(sums.total % 100n).toBe(0n);
  }
  expect(sumsOf(make([line("x", "1"), line("1", "")])).lines).toEqual([null, null]);
});

test("a GSTIN with a mistake is noticed, and tells its state", () => {
  expect(isGstin("27AAPFU0939F1ZV")).toBe(true);
  expect(isGstin("27AAPFU0939F1ZW")).toBe(false);
  expect(isGstin("27AAPFU0993F1ZV")).toBe(false);
  expect(isGstin("27AAPFU0939F1Z")).toBe(false);
  expect([stateOf("27AAPFU0939F1ZV"), stateOf("25"), stateOf("99"), stateOf("")]).toEqual(["27", "26", null, null]);
});
