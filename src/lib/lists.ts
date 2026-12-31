/** `3` → `[0, 1, 2]`, such as the numbers of all pages. */
export const countTo = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/** One item in another place. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Takes the chosen items out and puts them back together, with the first of them at `at`, or at the end when that is too far. */
export function placeItems<T>(items: readonly T[], chosen: (item: T) => boolean, at: number): T[] {
  const rest = items.filter((item) => !chosen(item));
  return [...rest.slice(0, at), ...items.filter(chosen), ...rest.slice(at)];
}

/** The same, but before the item that is at `to` now. */
export const moveItems = <T>(items: readonly T[], chosen: (item: T) => boolean, to: number): T[] =>
  placeItems(items, chosen, items.slice(0, to).filter((item) => !chosen(item)).length);
