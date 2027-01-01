import { fromBase64, textOf } from "./base64";
import { formatJson } from "./json";

/** What can be read in a token without its key. */
export interface Token {
  header: string;
  /** `null` when it is encrypted. */
  payload: string | null;
  /** The name of the way it says that it was signed. */
  algorithm: string | null;
  /** In seconds since 1970. */
  times: Partial<Record<"iat" | "nbf" | "exp", number>>;
}

const part = (text: string): string => {
  const json = textOf(fromBase64(text));
  if (json === null) throw new Error("not text");
  return formatJson(json, "  ", false);
};

/** Reads a token, or gives `null` when it is none. It says nothing about who made it. */
export function readToken(text: string): Token | null {
  const parts = text.trim().replace(/^(?:authorization:\s*)?bearer\s+/i, "").split(".");
  // Five parts are an encrypted one, of which only the first can be read.
  if (parts.length !== 3 && parts.length !== 5) return null;
  try {
    const header = part(parts[0]!);
    const payload = parts.length === 3 ? part(parts[1]!) : null;
    const [about, claims] = [JSON.parse(header), payload === null ? {} : JSON.parse(payload)] as Record<string, unknown>[];
    if (!about || typeof about !== "object" || !claims || typeof claims !== "object") return null;
    const times: Token["times"] = {};
    for (const name of ["iat", "nbf", "exp"] as const) {
      const time = claims[name];
      // What is later than a date can be is not a time.
      if (typeof time === "number" && Math.abs(time) < 8.64e12) times[name] = time;
    }
    return { header, payload, algorithm: typeof about["alg"] === "string" ? about["alg"] : null, times };
  } catch {
    return null;
  }
}
