export type PhotoFilter = "none" | "vivid" | "warm" | "cool" | "fade" | "mono" | "noir" | "sepia";

/** What can be moved both ways, from -100 to 100, where 0 changes nothing. */
export const BOTH_WAYS = [
  "brightness", "contrast", "highlights", "shadows", "whites", "blacks", "warmth", "tint", "saturation", "vibrance", "clarity", "vignette",
] as const;
/** What can only be added, from 0 to 100. */
export const ONE_WAY = ["sharpness", "noise"] as const;

export type SliderName = (typeof BOTH_WAYS)[number] | (typeof ONE_WAY)[number];
export type Sliders = Record<SliderName, number>;

/** Light and color of a photo. */
export interface Adjustments extends Sliders {
  filter: PhotoFilter;
  /** How much of the filter, 0 to 100. */
  strength: number;
}

export const PLAIN_SLIDERS = Object.fromEntries([...BOTH_WAYS, ...ONE_WAY].map((name) => [name, 0])) as Sliders;
export const PLAIN_LOOK: Adjustments = { ...PLAIN_SLIDERS, filter: "none", strength: 100 };

export const isPlain = (look: Adjustments): boolean =>
  (look.filter === "none" || look.strength === 0) && [...BOTH_WAYS, ...ONE_WAY].every((name) => look[name] === 0);

/** The sliders of the first with a part of the second on top, none of them past its end. */
export function addSliders(first: Sliders, second: Sliders, part = 1): Sliders {
  const added = (name: SliderName, low: number) => [name, Math.round(Math.min(100, Math.max(low, first[name] + second[name] * part)))];
  return Object.fromEntries([...BOTH_WAYS.map((name) => added(name, -100)), ...ONE_WAY.map((name) => added(name, 0))]) as Sliders;
}
