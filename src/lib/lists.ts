/** `3` → `[0, 1, 2]`, such as the numbers of all pages. */
export const countTo = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/** One item in another place. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Takes the chosen items out and puts them back together, before the item that is at `to` now. */
export function moveItems<T>(items: readonly T[], chosen: (item: T) => boolean, to: number): T[] {
  const before = items.slice(0, to).filter((item) => !chosen(item));
  const after = items.slice(to).filter((item) => !chosen(item));
  return [...before, ...items.filter(chosen), ...after];
}
