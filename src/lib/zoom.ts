/** What people can choose, where 1 is the real size. */
export const LEVELS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5] as const;
const STEPS = [0.05, 0.1, ...LEVELS, 8, 12, 20, 40, 80];

/** The next step up or down. One that is as good as here is no step. */
export function nextLevel(now: number, way: 1 | -1): number {
  if (way > 0) return STEPS.find((step) => step > now * 1.02) ?? now * 1.5;
  return STEPS.findLast((step) => step < now * 0.98) ?? now / 1.5;
}

/** The smallest of some sizes that is large enough, so that not every little zoom draws a new picture. */
export const enoughOf = (sizes: readonly number[], needed: number): number => sizes.find((size) => size >= needed) ?? sizes.at(-1)!;
