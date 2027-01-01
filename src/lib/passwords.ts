export const LETTERS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!#$%&*+-=?@_~^.,:;",
} as const;
export type LetterKind = keyof typeof LETTERS;
/** Letters that look like others in many fonts. */
const ALIKE = /[Il1|O0o]/g;

/** A whole number from 0 up to, but without, `limit`, each as likely as the others. */
export function randomBelow(limit: number): number {
  const room = new Uint32Array(1);
  // The last numbers would make the first results more likely, so they are drawn again.
  const fair = Math.floor(2 ** 32 / limit) * limit;
  do crypto.getRandomValues(room); while (room[0]! >= fair);
  return room[0]! % limit;
}

export const lettersOf = (kinds: readonly LetterKind[], clear: boolean): string[] =>
  kinds.map((kind) => (clear ? LETTERS[kind].replace(ALIKE, "") : LETTERS[kind]));

/** Every kind is in it at least once. What lacks one is drawn again as a whole, so that no place is more likely to have a certain kind. */
export function makePassword(length: number, sets: readonly string[]): string {
  const all = sets.join("");
  if (!all || length < sets.length) return "";
  for (;;) {
    const password = Array.from({ length }, () => all[randomBelow(all.length)]!).join("");
    if (sets.every((set) => [...password].some((letter) => set.includes(letter)))) return password;
  }
}

/** How many bits somebody would have to guess. Those without one of the kinds are so few that they do not matter. */
export const bitsOf = (length: number, sets: readonly string[]): number => Math.floor(length * Math.log2(sets.join("").length || 1));
