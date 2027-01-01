import { createMD5, createSHA1, createSHA256, createSHA384, createSHA512 } from "hash-wasm";

export const HASHES = ["SHA-256", "SHA-512", "SHA-384", "SHA-1", "MD5"] as const;
export type HashName = (typeof HASHES)[number];
export type Hashes = Record<HashName, string>;
const MAKERS = { "SHA-256": createSHA256, "SHA-512": createSHA512, "SHA-384": createSHA384, "SHA-1": createSHA1, MD5: createMD5 };
const PART = 4_000_000;

/** All of them in one go, so that a file is only read once, and never as a whole. */
export async function hashesOf(file: Blob, report: (portion: number) => void): Promise<Hashes> {
  const makers = await Promise.all(HASHES.map((name) => MAKERS[name]()));
  for (let at = 0; at < file.size; at += PART) {
    const bytes = new Uint8Array(await file.slice(at, at + PART).arrayBuffer());
    for (const maker of makers) maker.update(bytes);
    report(Math.min(1, (at + PART) / file.size));
  }
  return Object.fromEntries(HASHES.map((name, i) => [name, makers[i]!.digest("hex")])) as Hashes;
}
