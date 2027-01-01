import { divided, parseNumber } from "./rupees";

/** States and union territories by their GST codes, as the e-invoice portal of the government lists them. 25 became part of 26 in 2020. */
export const STATES = {
  "35": "Andaman and Nicobar Islands", "37": "Andhra Pradesh", "12": "Arunachal Pradesh", "18": "Assam", "10": "Bihar", "04": "Chandigarh", "22": "Chhattisgarh",
  "26": "Dadra and Nagar Haveli and Daman and Diu", "07": "Delhi", "30": "Goa", "24": "Gujarat", "06": "Haryana", "02": "Himachal Pradesh", "01": "Jammu and Kashmir",
  "20": "Jharkhand", "29": "Karnataka", "32": "Kerala", "38": "Ladakh", "31": "Lakshadweep", "23": "Madhya Pradesh", "27": "Maharashtra", "14": "Manipur", "17": "Meghalaya",
  "15": "Mizoram", "13": "Nagaland", "21": "Odisha", "34": "Puducherry", "03": "Punjab", "08": "Rajasthan", "11": "Sikkim", "33": "Tamil Nadu", "36": "Telangana",
  "16": "Tripura", "09": "Uttar Pradesh", "05": "Uttarakhand", "19": "West Bengal", "97": "Other Territory",
} as const;
export type StateCode = keyof typeof STATES;
/** Without a parliament of their own, so their half of the tax has another name. */
const UNION: readonly string[] = ["35", "04", "26", "38", "31", "97"];
const MOVED: Record<string, StateCode> = { "25": "26", "28": "37" };

const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Whether the last letter of a GSTIN fits the others, which finds most typing mistakes. It does not say that the number exists. */
export function isGstin(text: string): boolean {
  if (!/^\d{2}[A-Z\d]{13}$/.test(text)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const product = LETTERS.indexOf(text[i]!) * ((i % 2) + 1);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return LETTERS[(36 - (sum % 36)) % 36] === text[14];
}
/** The state that a GSTIN begins with. */
export const stateOf = (gstin: string): StateCode | null => {
  const code = gstin.slice(0, 2);
  return code in STATES ? (code as StateCode) : MOVED[code] ?? null;
};

/** `tax` has GST, `supply` is for those who may not ask for it, `plain` knows nothing of GST. */
export type InvoiceKind = "tax" | "supply" | "plain" | "receipt";
export interface Party {
  name: string;
  address: string;
  gstin: string;
  state: StateCode | "";
  contact: string;
}
/** As it was typed. */
export interface InvoiceLine {
  text: string;
  code: string;
  quantity: string;
  unit: string;
  price: string;
  /** In percent, as `rate`. */
  discount: string;
  rate: string;
}
export interface Invoice {
  kind: InvoiceKind;
  /** A receipt can be with GST too. */
  withTax: boolean;
  number: string;
  date: string | null;
  due: string | null;
  seller: Party;
  buyer: Party;
  /** Where the goods go, when that is not the address of the buyer. */
  delivery: string;
  /** Empty for the state of the buyer. */
  place: StateCode | "";
  /** The buyer pays the tax to the government. */
  reverse: boolean;
  round: boolean;
  lines: InvoiceLine[];
  method: string;
  payment: string;
  notes: string;
  /** For whom this copy is. */
  copy: string;
}

export const isTaxed = ({ kind, withTax }: Invoice): boolean => kind === "tax" || (kind === "receipt" && withTax);

/** Numbers of one line. The quantity and the percentages are in thousandths. */
export interface LineSum {
  quantity: bigint;
  price: bigint;
  discount: bigint;
  rate: bigint;
  /** In paise, from here on. */
  before: bigint;
  taxable: bigint;
  /** Each of the two halves, or 0 when there is only one tax. */
  half: bigint;
  /** All of the tax. */
  tax: bigint;
}
export interface InvoiceSums {
  /** `null` for a line that is not complete. */
  lines: (LineSum | null)[];
  /** The tax goes to one state, as two halves. */
  within: boolean;
  /** What the half of the state is called. */
  union: boolean;
  place: StateCode | "";
  byRate: { rate: bigint; taxable: bigint; half: bigint; tax: bigint }[];
  before: bigint;
  discount: bigint;
  taxable: bigint;
  tax: bigint;
  rounding: bigint;
  total: bigint;
}

const PERCENT = 100_000n;
function sumOf(line: InvoiceLine, taxed: boolean, within: boolean): LineSum | null {
  const quantity = parseNumber(line.quantity, 3);
  const price = parseNumber(line.price, 2);
  const discount = parseNumber(line.discount || "0", 3);
  const rate = taxed ? parseNumber(line.rate || "0", 3) : 0n;
  if (!line.text.trim() || quantity === null || price === null || discount === null || discount > PERCENT || rate === null || rate > PERCENT) return null;
  const before = divided(quantity * price, 1000n);
  const taxable = before - divided(before * discount, PERCENT);
  const half = within ? divided(taxable * rate, PERCENT * 2n) : 0n;
  return { quantity, price, discount, rate, before, taxable, half, tax: within ? half * 2n : divided(taxable * rate, PERCENT) };
}

/** Everything is rounded to the paisa on its own line, so that what is shown adds up exactly. */
export function sumsOf(invoice: Invoice): InvoiceSums {
  const taxed = isTaxed(invoice);
  const place = invoice.place || invoice.buyer.state || invoice.seller.state;
  const within = place === invoice.seller.state;
  const lines = invoice.lines.map((line) => sumOf(line, taxed, within));
  const sums = { before: 0n, taxable: 0n, tax: 0n };
  const byRate = new Map<bigint, InvoiceSums["byRate"][number]>();
  for (const line of lines) {
    if (!line) continue;
    sums.before += line.before;
    sums.taxable += line.taxable;
    sums.tax += line.tax;
    const same = byRate.get(line.rate) ?? { rate: line.rate, taxable: 0n, half: 0n, tax: 0n };
    byRate.set(line.rate, { rate: line.rate, taxable: same.taxable + line.taxable, half: same.half + line.half, tax: same.tax + line.tax });
  }
  const exact = sums.taxable + (invoice.reverse && taxed ? 0n : sums.tax);
  const total = invoice.round ? divided(exact, 100n) * 100n : exact;
  return {
    ...sums, lines, within, union: UNION.includes(place), place, total, rounding: total - exact, discount: sums.before - sums.taxable,
    byRate: taxed ? [...byRate.values()].sort((a, b) => (a.rate < b.rate ? -1 : 1)) : [],
  };
}
