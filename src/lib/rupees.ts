/** Money as whole paise and other numbers as whole parts, in `bigint`, so that nothing is ever lost to a fraction. */

/** `1,250.5` with two places is 125050. `null` for anything else than such a number. */
export function parseNumber(text: string, places: number): bigint | null {
  const found = /^(\d*)(?:\.(\d*))?$/.exec(text.replace(/[\s,₹]/g, ""));
  const [, whole = "", parts = ""] = found ?? [];
  if (!found || !(whole + parts) || whole.length > 13 || parts.length > places) return null;
  return BigInt(whole + parts.padEnd(places, "0"));
}

/** Half a part and more goes up, as the law says for tax. Only for numbers that are not negative. */
export const divided = (value: bigint, by: bigint): bigint => (value * 2n + by) / (by * 2n);

/** With the commas of India: `12,34,567.50`. */
export function rupees(paise: bigint): string {
  const size = paise < 0n ? -paise : paise;
  const whole = String(size / 100n);
  const grouped = whole.length > 3 ? `${whole.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ",")},${whole.slice(-3)}` : whole;
  return `${paise < 0n ? "-" : ""}${grouped}.${String(size % 100n).padStart(2, "0")}`;
}

/** A number as it was meant, without what follows it for nothing: 18000 with three places is `18`. */
export function plainNumber(value: bigint, places: number): string {
  const all = String(value).padStart(places + 1, "0");
  return `${all.slice(0, all.length - places)}.${all.slice(all.length - places)}`.replace(/\.?0+$/, "");
}

export interface NumberWords {
  /** From nothing to nineteen. */
  small: readonly string[];
  /** Twenty, thirty and so on. */
  tens: readonly string[];
  hundred: string;
  /** The largest first. */
  large: readonly (readonly [value: number, word: string])[];
}
const words = (value: bigint, names: NumberWords): string => {
  const n = Number(value);
  for (const [size, word] of names.large) if (n >= size) return joined(words(value / BigInt(size), names), word, value % BigInt(size), names);
  if (n >= 100) return joined(names.small[Math.floor(n / 100)]!, names.hundred, value % 100n, names);
  if (n < 20) return names.small[n]!;
  return names.tens[Math.floor(n / 10) - 2]! + (n % 10 ? `-${names.small[n % 10]!}` : "");
};
const joined = (count: string, word: string, rest: bigint, names: NumberWords) => `${count} ${word}${rest ? ` ${words(rest, names)}` : ""}`;
/** Whole numbers in words, with lakh and crore. */
export const inWords = (value: bigint, names: NumberWords): string => words(value, names);
