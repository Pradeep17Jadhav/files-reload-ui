/** What is known about a video after reading only where things are in it. */
export interface VideoInfo {
  seconds: number;
  /** When each picture begins that can be shown without those before it, in seconds. A cut without writing the video again can only begin there. */
  keys: Float64Array;
  sounds: number;
}

/** What to take out of a video. */
export interface Cut {
  /** In seconds. `null` for all of it. */
  span: { start: number; end: number } | null;
  picture: boolean;
  sound: boolean;
}

/** Where a cut really begins: at the last picture that can begin one. */
export function keyBefore(keys: ArrayLike<number>, time: number): number {
  let found = keys[0] ?? 0;
  for (let i = 0; i < keys.length && keys[i]! <= time + 0.001; i++) found = keys[i]!;
  return found;
}
