/** What is written in QR codes: the texts that phones understand, and what such a text says. */

export type WifiSafety = "WPA" | "WEP" | "nopass";
export interface Wifi {
  name: string;
  password: string;
  safety: WifiSafety;
  hidden: boolean;
}
export interface Upi {
  /** The address that gets the money, such as `name@bank`. */
  id: string;
  name: string;
  /** In rupees. Empty to let the payer choose. */
  amount: string;
  note: string;
}

const escaped = (text: string): string => text.replace(/[\\;,":]/g, "\\$&");

/** Signs that mean something in this format get a backslash, or the phone would read another name or password. */
export const wifiText = ({ name, password, safety, hidden }: Wifi): string =>
  `WIFI:T:${safety};S:${escaped(name)};${safety === "nopass" ? "" : `P:${escaped(password)};`}${hidden ? "H:true;" : ""};`;

/** Half of a pair of surrogates cannot be written in an address. */
const inAddress = (text: string): string => encodeURIComponent(text.replace(/\p{Surrogate}/gu, "\ufffd"));

export const isUpiId = (id: string): boolean => /^[a-z0-9._-]{2,256}@[a-z][a-z0-9.]{1,63}$/i.test(id.trim());
/** More than nothing, with two digits for the paise at most. */
export const isAmount = (amount: string): boolean => /^\d{1,9}(\.\d{1,2})?$/.test(amount.trim()) && Number(amount) > 0;

export function upiText({ id, name, amount, note }: Upi): string {
  // The @ stays as it is, since some payment apps do not understand it in any other form.
  const fields = [["pa", inAddress(id.trim()).replaceAll("%40", "@")], ["pn", inAddress(name.trim())],
    ["am", amount.trim() && Number(amount).toFixed(2)], ["cu", "INR"], ["tn", inAddress(note.trim())]];
  return `upi://pay?${fields.filter(([, value]) => value).map(([key, value]) => `${key}=${value}`).join("&")}`;
}

export type ReadCode =
  | { kind: "link"; site: string }
  | ({ kind: "wifi" } & Wifi)
  | ({ kind: "upi" } & Upi)
  | { kind: "email" | "phone" | "message" | "place" | "contact" | "event" | "login" | "text" };

const STARTS = [
  ["email", /^(mailto:|matmsg:)/i], ["phone", /^tel:/i], ["message", /^(sms|smsto|mmsto):/i], ["place", /^geo:/i],
  ["contact", /^(begin:vcard|mecard:)/i], ["event", /^begin:(vevent|vcalendar)/i], ["login", /^otpauth:/i],
] as const;

/** The fields of `WIFI:T:WPA;S:name;;`, where a backslash keeps the next sign from ending a field. */
function wifiFields(text: string): Map<string, string> {
  const fields = new Map<string, string>();
  for (const [, key, value] of text.slice(5).matchAll(/([A-Z]\w*):((?:\\[^]|[^\\;])*);/gi)) fields.set(key!.toUpperCase(), value!.replace(/\\([^])/g, "$1"));
  return fields;
}

/** Tells what a scanned text is for. Nothing is opened. */
export function readCode(text: string): ReadCode {
  if (/^wifi:/i.test(text)) {
    const fields = wifiFields(text);
    const name = fields.get("S");
    const safety = (fields.get("T") ?? "nopass").toUpperCase();
    if (name) return { kind: "wifi", name, password: fields.get("P") ?? "", safety: safety === "WEP" ? "WEP" : safety === "NOPASS" || !safety ? "nopass" : "WPA", hidden: fields.get("H")?.toLowerCase() === "true" };
  }
  if (/^upi:\/\/pay\?/i.test(text)) {
    const fields = new URLSearchParams(text.slice(text.indexOf("?") + 1));
    const value = (key: string) => fields.get(key) ?? "";
    return { kind: "upi", id: value("pa"), name: value("pn"), amount: value("am"), note: value("tn") };
  }
  if (/^https?:\/\//i.test(text)) {
    try {
      return { kind: "link", site: new URL(text).hostname };
    } catch {
      return { kind: "text" };
    }
  }
  return { kind: STARTS.find(([, start]) => start.test(text))?.[0] ?? "text" };
}
