const numbers = new WeakMap<Blob, number>();
let next = 1;

const numberOf = (blob: Blob): number => {
  if (!numbers.has(blob)) numbers.set(blob, next++);
  return numbers.get(blob)!;
};

/**
 * A text that is the same as long as some settings are, to know when a preview or a result is out of date.
 * Pictures count by which one it is. Passwords must never go in here: `useSecret` has a number to use for them.
 */
export const keyOf = (settings: unknown): string =>
  JSON.stringify(settings, (_, value: unknown) => (value instanceof Blob ? `blob ${numberOf(value)}` : value instanceof Set ? [...value] : value)) ?? "";
