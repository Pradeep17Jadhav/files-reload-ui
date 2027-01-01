import { clamp, sum } from "../../lib/numbers";
import { around } from "./spans";
import { BANDS, lengthOf, secondsOf, type AudioOp, type Fades, type FadeShape, type Layer, type Levels, type Pcm, type Span } from "./types";

/** Everything that changes sound, without anything of a browser in it. */

type Channel = Float32Array<ArrayBuffer>;
/** The same for each channel. Mono on both sides is the same channel twice, which needs the work only once. */
const each = ({ rate, channels: [left, right] }: Pcm, change: (channel: Channel) => Channel, newRate = rate): Pcm => {
  const first = change(left!);
  return { rate: newRate, channels: right ? [first, right === left ? first : change(right)] : [first] };
};
const gainOf = (db: number) => 10 ** (db / 20);
const decibelsOf = (gain: number) => 20 * Math.log10(gain);

export function peakOf({ channels }: Pcm): number {
  let peak = 0;
  for (const channel of channels) for (let i = 0; i < channel.length; i++) peak = Math.max(peak, Math.abs(channel[i]!));
  return peak;
}

export function levelsOf(pcm: Pcm): Levels {
  const peak = peakOf(pcm);
  return { loudness: loudnessOf(pcm), peak: peak ? decibelsOf(peak) : null };
}

/** How loud a fade is when `x` of it is over, from 0 to 1. */
const FADE: Record<FadeShape, (x: number) => number> = {
  // A curve that the ear hears as even.
  smooth: (x) => Math.sin(x * (Math.PI / 2)) ** 2,
  even: (x) => x,
  slow: (x) => x ** 3,
  fast: (x) => Math.sin(x * (Math.PI / 2)),
};
export const fadeAt = (shape: FadeShape, x: number): number => FADE[shape](clamp(x, 0, 1));
/** Fades that fit: when both together are longer than the sound, they meet on the way. */
export function fitFades({ in: rise, out: fall, shape }: Fades, seconds: number): Fades {
  const room = Math.min(1, seconds / (rise + fall || 1));
  return { in: rise * room, out: fall * room, shape };
}

const commonPart = (a: number, b: number): number => (b ? commonPart(b, a % b) : a);

/**
 * Reads the sound `from / to` samples further at a time, with a filter that keeps out tones that no longer fit. Both are whole
 * numbers, so the places between two samples repeat, and the filter is worked out once for each of them.
 */
function readAt(channel: Channel, from: number, to: number, length: number): Channel {
  const common = commonPart(from, to);
  const [far, phases] = [from / common, to / common];
  const cutoff = Math.min(1, to / from) * 0.96;
  const half = Math.ceil(16 / cutoff);
  const taps = half * 2;
  const table = new Float32Array(Math.min(phases, length) * taps);
  for (let n = 0, phase = 0; n < phases && n < length; n++, phase = (phase + far) % phases) {
    // In the order in which they are needed, one row after the other.
    const row = n * taps;
    let sum = 0;
    for (let tap = 0; tap < taps; tap++) {
      const x = tap - half + 1 - phase / phases;
      const window = Math.abs(x) >= half ? 0 : 0.42 + 0.5 * Math.cos((Math.PI * x) / half) + 0.08 * Math.cos((2 * Math.PI * x) / half);
      const value = (x === 0 ? 1 : Math.sin(Math.PI * x * cutoff) / (Math.PI * x * cutoff)) * window;
      table[row + tap] = value;
      sum += value;
    }
    for (let tap = 0; tap < taps; tap++) table[row + tap]! /= sum;
  }
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const row = (i % phases) * taps;
    const first = Math.floor((i * far) / phases) - half + 1;
    const end = Math.min(taps, channel.length - first);
    let value = 0;
    for (let tap = Math.max(0, -first); tap < end; tap++) value += channel[first + tap]! * table[row + tap]!;
    out[i] = value;
  }
  return out;
}

/** The same sound with another number of samples for each second. */
export function resample(pcm: Pcm, rate: number): Pcm {
  if (rate === pcm.rate) return pcm;
  const length = Math.max(1, Math.round((lengthOf(pcm) * rate) / pcm.rate));
  return each(pcm, (channel) => readAt(channel, pcm.rate, rate, length), rate);
}

const sampleAt = (pcm: Pcm, seconds: number) => clamp(Math.round(seconds * pcm.rate), 0, lengthOf(pcm));

/** Only this part. */
export function trim(pcm: Pcm, { start, end }: Span): Pcm {
  const from = Math.min(sampleAt(pcm, start), lengthOf(pcm) - 1);
  const to = Math.max(from + 1, sampleAt(pcm, end));
  return from === 0 && to === lengthOf(pcm) ? pcm : each(pcm, (channel) => channel.slice(from, to));
}

/** Parts of a sound one after the other. Where two meet, they melt together for a moment, so that nothing clicks. */
function joinSpans(pcm: Pcm, kept: readonly Span[]): Pcm {
  const soft = Math.round(pcm.rate * 0.005);
  const parts = kept.map(({ start, end }) => [sampleAt(pcm, start), sampleAt(pcm, end)] as const).filter(([from, to]) => to > from)
    .map(([from, to]) => each(pcm, (channel) => channel.subarray(from, to)));
  return joinSounds(parts, parts.map(() => soft), pcm);
}

/**
 * Where sounds of these lengths begin one after the other. Each of `joins` is between a sound and the next: how much they
 * share, or the pause between them when it is below 0. No sound shares more than half of itself on each side.
 */
export function placesOf(lengths: readonly number[], joins: readonly number[]): { starts: number[]; joins: number[]; length: number } {
  const starts: number[] = [];
  const fitted: number[] = [];
  let at = 0;
  lengths.forEach((length, i) => {
    starts.push(at);
    const next = lengths[i + 1];
    if (next === undefined) { at += length; return; }
    const shared = Math.min(joins[i] ?? 0, length / 2, next / 2);
    fitted.push(shared);
    at += length - shared;
  });
  return { starts, joins: fitted, length: at };
}

/** Sounds with the same rate and channels, each melting into the next. `joins` as in `placesOf`, in samples. */
function joinSounds(parts: readonly Pcm[], joins: readonly number[], like: Pcm): Pcm {
  if (!parts.length) return each(like, () => new Float32Array(1));
  const places = placesOf(parts.map(lengthOf), joins);
  const starts = places.starts.map(Math.round);
  /** How much a sound shares with the one before it, in whole samples. */
  const overlaps = parts.map((_, p) => (p ? Math.max(0, starts[p - 1]! + lengthOf(parts[p - 1]!) - starts[p]!) : 0));
  const length = Math.max(...starts.map((start, p) => start + lengthOf(parts[p]!)));
  return {
    rate: like.rate,
    channels: like.channels.map((_, c) => {
      const out = new Float32Array(length);
      parts.forEach((part, p) => {
        const channel = part.channels[c]!;
        const [start, before, after] = [starts[p]!, overlaps[p]!, overlaps[p + 1] ?? 0];
        const add = (from: number, to: number) => {
          for (let i = from; i < to; i++) {
            const left = channel.length - i;
            const rise = i < before ? Math.sin(((i + 0.5) / before) * (Math.PI / 2)) : 1;
            const fall = left <= after ? Math.sin(((left - 0.5) / after) * (Math.PI / 2)) : 1;
            out[start + i]! += channel[i]! * rise * fall;
          }
        };
        const alone = Math.max(before, channel.length - after);
        add(0, before);
        if (alone > before) out.set(channel.subarray(before, alone), start + before);
        add(alone, channel.length);
      });
      return out;
    }),
  };
}

/** Two channels out of more, as loud as people expect them (ITU-R BS.775). */
export function toStereo(channels: Channel[]): Channel[] {
  if (channels.length <= 2) return channels;
  const [left, right, ...rest] = channels as [Channel, Channel, ...Channel[]];
  // Without a middle: four in the corners. With one, and six or more, the fourth is only for the lowest tones and is left out.
  const middle = rest.length === 2 ? [] : rest.slice(0, 1);
  const back = rest.slice(rest.length === 2 ? 0 : rest.length > 3 ? 2 : 1);
  return [left, right].map((front, side) => {
    const others = [...middle, ...back.filter((_, i) => i % 2 === side)];
    const out = new Float32Array(front.length);
    for (let i = 0; i < out.length; i++) {
      let sum = 0;
      for (const other of others) sum += other[i]!;
      out[i] = (front[i]! + 0.707 * sum) / 1.6;
    }
    return out;
  });
}

/** One or two channels, as many as asked for. */
export function withChannels(pcm: Pcm, count: number): Pcm {
  if (pcm.channels.length === count) return pcm;
  return count === 1 ? toMono(pcm, "both") : { ...pcm, channels: [pcm.channels[0]!, pcm.channels[0]!] };
}

function toMono(pcm: Pcm, from: "both" | "left" | "right"): Pcm {
  const [left, right = left] = pcm.channels as [Channel, Channel?];
  if (from !== "both") return { ...pcm, channels: [from === "left" ? left : right] };
  const out = new Float32Array(left.length);
  for (let i = 0; i < out.length; i++) out[i] = (left[i]! + right[i]!) / 2;
  return { ...pcm, channels: [out] };
}

/** Makes sounds that come from different files fit each other. */
function alike(sounds: readonly Pcm[]): Pcm[] {
  const rate = Math.max(...sounds.map((sound) => sound.rate));
  const count = Math.max(...sounds.map(({ channels }) => channels.length));
  return sounds.map((sound) => withChannels(resample(sound, rate), count));
}

/** Several files one after the other. `joins` as in `placesOf`, in seconds. */
export function join(sounds: readonly Pcm[], joins: readonly number[]): Pcm {
  const parts = alike(sounds);
  const like = parts[0]!;
  return joinSounds(parts, joins.map((seconds) => seconds * like.rate), like);
}

/** How loud each stretch of `size` samples is, as the mean of the squares. Of two channels, the louder one counts. */
function powersOf(channels: readonly Channel[], size: number): Float64Array {
  const length = channels[0]!.length;
  const powers = new Float64Array(Math.ceil(length / size));
  for (const channel of channels) {
    for (let b = 0; b < powers.length; b++) {
      const end = Math.min(length, (b + 1) * size);
      let sum = 0;
      for (let i = b * size; i < end; i++) sum += channel[i]! * channel[i]!;
      powers[b] = Math.max(powers[b]!, sum / (end - b * size));
    }
  }
  return powers;
}

/** How loud music may be at each moment, so that a voice can be heard over it: lower from half a second before it until half a second after. */
function under(voices: readonly Channel[], rate: number, db: number): Channel {
  const size = Math.max(1, Math.round(rate * 0.02));
  const powers = powersOf(voices, size);
  const count = powers.length;
  const quiet = gainOf(-30) ** 2;
  const goal = new Float32Array(count).fill(1);
  const low = gainOf(-db);
  // Short pauses between words are no reason to come back.
  const wait = 50;
  let last = -Infinity;
  for (let b = 0; b < count; b++) {
    if (powers[b]! < quiet) continue;
    goal.fill(low, b - last <= wait ? last : b, b + 1);
    last = b;
  }
  const step = (1 - low) / 25;
  for (let b = 1; b < count; b++) goal[b] = Math.min(goal[b]!, goal[b - 1]! + step);
  for (let b = count - 2; b >= 0; b--) goal[b] = Math.min(goal[b]!, goal[b + 1]! + step);
  const out = new Float32Array(voices[0]!.length);
  for (let i = 0, b = 0; b < count; b++) {
    const now = goal[b]!;
    const change = ((goal[b + 1] ?? now) - now) / size;
    for (let k = 0; k < size && i < out.length; k++, i++) out[i] = now + change * k;
  }
  return out;
}

/** Several sounds at the same time. */
export function mix(layers: readonly Layer[]): Pcm {
  const sounds = alike(layers.map(({ pcm }) => pcm));
  const { rate, channels } = sounds[0]!;
  const ends = layers.map(({ at }, i) => Math.round(at * rate) + lengthOf(sounds[i]!));
  // What repeats has no end of its own, unless everything does.
  const fixed = ends.filter((_, i) => !layers[i]!.loop);
  const length = Math.max(1, ...(fixed.length ? fixed : ends));
  const sums = channels.map(() => new Float32Array(length));
  const add = (l: number, quieter: Channel | null) => {
    const { at, db, loop, in: rise, out: fall } = layers[l]!;
    const start = Math.round(at * rate);
    const size = lengthOf(sounds[l]!);
    const end = loop ? length : Math.min(length, start + size);
    const fades = fitFades({ in: rise, out: fall, shape: "smooth" }, Math.max(0, end - start) / rate);
    const [up, down] = [fades.in * rate, fades.out * rate];
    const gain = gainOf(db);
    sums.forEach((sum, c) => {
      const channel = sounds[l]!.channels[c]!;
      for (let i = start, k = 0; i < end; i++, k++) {
        if (k === size) k = 0;
        let loud = gain;
        if (i - start < up) loud *= fadeAt("smooth", (i - start) / up);
        if (end - 1 - i < down) loud *= fadeAt("smooth", (end - 1 - i) / down);
        if (quieter) loud *= quieter[i]!;
        sum[i]! += channel[k]! * loud;
      }
    });
  };
  const all = [...layers.keys()];
  const music = all.filter((l) => layers[l]!.duck > 0);
  for (const l of all) if (!music.includes(l)) add(l, null);
  // Worked out before any music is added to them, and once for all that goes down as far.
  const depths = new Set(music.length < layers.length ? music.map((l) => layers[l]!.duck) : []);
  const quieter = new Map([...depths].map((duck) => [duck, under(sums, rate, duck)]));
  for (const l of music) add(l, quieter.get(layers[l]!.duck) ?? null);
  return limit({ rate, channels: sums });
}

/** Turns down the moments that are too loud, and only those, a little before they come. */
export function limit(pcm: Pcm, most = 0.989): Pcm {
  if (peakOf(pcm) <= most) return pcm;
  const length = lengthOf(pcm);
  const gain = new Float32Array(length);
  const [left, right = left] = pcm.channels as [Channel, Channel?];
  for (let i = 0; i < length; i++) {
    const peak = Math.max(Math.abs(left[i]!), Math.abs(right[i]!));
    gain[i] = peak > most ? most / peak : 1;
  }
  const attack = 1 / (0.004 * pcm.rate);
  const release = 1 / (0.12 * pcm.rate);
  for (let i = length - 2; i >= 0; i--) gain[i] = Math.min(gain[i]!, gain[i + 1]! + attack);
  for (let i = 1; i < length; i++) gain[i] = Math.min(gain[i]!, gain[i - 1]! + release);
  return each(pcm, (channel) => {
    const out = new Float32Array(length);
    for (let i = 0; i < length; i++) out[i] = channel[i]! * gain[i]!;
    return out;
  });
}

/** Turns a part round, and dips for a moment where it meets the rest, so that nothing clicks. */
function reversePart(pcm: Pcm, from: number, to: number): Pcm {
  const soft = Math.max(1, Math.round(pcm.rate * 0.003));
  return each(pcm, (channel) => {
    const out = channel.slice();
    out.subarray(from, to).reverse();
    for (const edge of [from, to]) {
      if (edge <= 0 || edge >= out.length) continue;
      for (let i = Math.max(0, edge - soft); i < Math.min(out.length, edge + soft); i++) out[i]! *= Math.abs(i + 0.5 - edge) / soft;
    }
    return out;
  });
}

const amplify = (pcm: Pcm, db: number): Pcm => {
  const gain = gainOf(db);
  return each(pcm, (channel) => {
    const out = new Float32Array(channel.length);
    for (let i = 0; i < out.length; i++) out[i] = channel[i]! * gain;
    return out;
  });
};

type Biquad = readonly [b0: number, b1: number, b2: number, a1: number, a2: number];
/** A copy of a channel after some filters, one after the other. */
function filtered(channel: Channel, filters: readonly Biquad[]): Channel {
  const out = channel.slice();
  for (const [b0, b1, b2, a1, a2] of filters) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < out.length; i++) {
      const x = out[i]!;
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      out[i] = y;
    }
  }
  return out;
}

/** One band of an equalizer. The lowest and the highest also change everything beyond them. */
function bandFilter(index: number, db: number, rate: number): Biquad | null {
  const frequency = BANDS[index]!;
  if (!db || frequency >= rate * 0.45) return null;
  const a = 10 ** (db / 40);
  const w = (2 * Math.PI * frequency) / rate;
  const cos = Math.cos(w);
  const shelf = index === 0 ? 1 : index === BANDS.length - 1 ? -1 : 0;
  if (!shelf) {
    const alpha = Math.sin(w) / (2 * 1.41);
    const a0 = 1 + alpha / a;
    return [(1 + alpha * a) / a0, (-2 * cos) / a0, (1 - alpha * a) / a0, (-2 * cos) / a0, (1 - alpha / a) / a0];
  }
  const k = 2 * Math.sqrt(a) * (Math.sin(w) / Math.SQRT2);
  const c = shelf * cos;
  const a0 = a + 1 + (a - 1) * c + k;
  return [
    (a * (a + 1 - (a - 1) * c + k)) / a0, (shelf * 2 * a * (a - 1 - (a + 1) * c)) / a0, (a * (a + 1 - (a - 1) * c - k)) / a0,
    (shelf * -2 * (a - 1 + (a + 1) * c)) / a0, (a + 1 + (a - 1) * c - k) / a0,
  ];
}

const equalize = (pcm: Pcm, bands: readonly number[]): Pcm => {
  const filters = bands.map((db, i) => bandFilter(i, db, pcm.rate)).filter((each) => each !== null);
  return limit(each(pcm, (channel) => filtered(channel, filters)));
};

/** By how many decibels an equalizer changes a tone. */
export function responseOf(bands: readonly number[], frequency: number, rate = 48000): number {
  const w = (2 * Math.PI * frequency) / rate;
  const size = (a: number, b: number, c: number) => Math.hypot(a + b * Math.cos(w) + c * Math.cos(2 * w), b * Math.sin(w) + c * Math.sin(2 * w));
  return bands.reduce((sum, db, i) => {
    const filter = bandFilter(i, db, rate);
    return filter ? sum + decibelsOf(size(filter[0], filter[1], filter[2]) / size(1, filter[3], filter[4])) : sum;
  }, 0);
}

/** The two filters of ITU-R BS.1770, which hear as people do. */
function hearing(rate: number): [Biquad, Biquad] {
  const high = (() => {
    const k = Math.tan((Math.PI * 1681.974450955533) / rate);
    const q = 0.7071752369554196;
    const vh = 10 ** (3.999843853973347 / 20);
    const vb = vh ** 0.4996667741545416;
    const a0 = 1 + k / q + k * k;
    return [(vh + (vb * k) / q + k * k) / a0, (2 * (k * k - vh)) / a0, (vh - (vb * k) / q + k * k) / a0, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0] as const;
  })();
  const low = (() => {
    const k = Math.tan((Math.PI * 38.13547087602444) / rate);
    const q = 0.5003270373238773;
    const a0 = 1 + k / q + k * k;
    return [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0] as const;
  })();
  return [high, low];
}

/** How loud a sound is for people, in LUFS (EBU R 128), or `null` for silence. */
export function loudnessOf(pcm: Pcm): number | null {
  const filters = hearing(pcm.rate);
  // Blocks of 400 milliseconds, one every 100. Each of these steps is part of up to four blocks, and is summed up once.
  const hop = Math.round(pcm.rate * 0.1);
  const length = lengthOf(pcm);
  const count = Math.max(1, Math.floor(length / hop) - 3);
  const powers = new Float64Array(count);
  const add = (channel: Channel, weight: number) => {
    const heard = filtered(channel, filters);
    const steps = new Float64Array(count + 3);
    for (let s = 0; s < steps.length; s++) {
      let sum = 0;
      for (let i = s * hop, end = Math.min(length, i + hop); i < end; i++) sum += heard[i]! * heard[i]!;
      steps[s] = sum;
    }
    for (let b = 0; b < count; b++) powers[b]! += ((steps[b]! + steps[b + 1]! + steps[b + 2]! + steps[b + 3]!) / Math.min(hop * 4, length)) * weight;
  };
  const [left, right = left] = pcm.channels as [Channel, Channel?];
  // One channel comes out of both speakers, so it is as loud as the same sound in two.
  add(left, right === left ? 2 : 1);
  if (right !== left) add(right, 1);
  const level = (power: number) => -0.691 + 10 * Math.log10(power);
  const mean = (list: Float64Array) => sum(list) / list.length;
  const loud = powers.filter((power) => level(power) > -70);
  if (!loud.length) return null;
  const gate = level(mean(loud)) - 10;
  return level(mean(loud.filter((power) => level(power) > gate)));
}

/** Where nothing is heard for at least `least` seconds. */
export function silencesIn(pcm: Pcm, threshold: number, least: number): Span[] {
  const size = Math.max(1, Math.round(pcm.rate * 0.02));
  const quiet = gainOf(threshold) ** 2;
  const powers = powersOf(pcm.channels, size);
  const found: Span[] = [];
  let start = -1;
  for (let b = 0; b <= powers.length; b++) {
    if (b < powers.length && powers[b]! < quiet) {
      if (start < 0) start = b;
    } else if (start >= 0) {
      const [from, to] = [start * size, Math.min(b * size, lengthOf(pcm))];
      if ((to - from) / pcm.rate >= least) found.push({ start: from / pcm.rate, end: to / pcm.rate });
      start = -1;
    }
  }
  return found;
}

/** The level below which a recording is silent: a little above its own noise, and well below what is said. */
export function quietLevel(pcm: Pcm): number {
  const size = Math.max(1, Math.round(pcm.rate * 0.05));
  const whole = Math.floor(lengthOf(pcm) / size);
  if (!whole) return -40;
  const levels = powersOf(pcm.channels, size).subarray(0, whole).map((power) => Math.max(-80, 10 * Math.log10(power + 1e-12))).sort();
  const [noise, loud] = [levels[Math.floor(whole * 0.05)]!, levels[Math.floor(whole * 0.9)]!];
  return Math.round(clamp(Math.min(noise + Math.max(6, (loud - noise) * 0.35), loud - 12), -70, -30));
}

/** What to take out so that no pause is longer than `keep`. At the start and at the end, only the side with sound needs a little room. */
export function pausesIn(pcm: Pcm, threshold: number, least: number, keep: number): Span[] {
  const end = secondsOf(pcm);
  return silencesIn(pcm, threshold, least)
    .map((span) => ({ start: span.start > 0 ? span.start + keep / 2 : 0, end: span.end < end ? span.end - keep / 2 : end }))
    .filter((span) => span.end > span.start);
}

/** The quietest moment near another one, where a cut is heard least. */
export function quietNear({ rate, channels }: Pcm, seconds: number, reach = 0.2): number {
  const size = Math.max(1, Math.round(rate * 0.01));
  const last = channels[0]!.length;
  const from = Math.max(0, Math.round((seconds - reach) * rate));
  const to = Math.min(last - size, Math.round((seconds + reach) * rate));
  const middle = seconds * rate;
  let best = { at: clamp(Math.round(middle), 0, last), score: Infinity };
  for (let at = from; at <= to; at += Math.ceil(size / 4)) {
    let sum = 0;
    for (const channel of channels) for (let i = at; i < at + size; i++) sum += channel[i]! * channel[i]!;
    // Of places that are as quiet as each other, the nearest.
    const score = Math.sqrt(sum / size) + 1e-5 * Math.abs(at + size / 2 - middle) / (reach * rate);
    if (score < best.score) best = { at: at + Math.round(size / 2), score };
  }
  return best.at / rate;
}

/** How high and low a wave goes in each of `count` equal parts: low, high, low, high… */
export function peaksOf({ channels }: Pcm, count: number, from = 0, to = channels[0]!.length): Float32Array<ArrayBuffer> {
  const peaks = new Float32Array(count * 2);
  for (let part = 0; part < count; part++) {
    const start = Math.floor(from + ((to - from) * part) / count);
    const end = Math.max(start + 1, Math.floor(from + ((to - from) * (part + 1)) / count));
    let [low, high] = [0, 0];
    for (const channel of channels) {
      for (let i = start; i < end && i < channel.length; i++) {
        const value = channel[i]!;
        if (value < low) low = value;
        if (value > high) high = value;
      }
    }
    peaks[part * 2] = low;
    peaks[part * 2 + 1] = high;
  }
  return peaks;
}

/** Changes speed or pitch. It is an engine of its own, so it comes from outside. */
export type Stretch = (pcm: Pcm, speed: number, semitones: number, voice: boolean, onProgress: (value: number) => void) => Promise<Pcm>;

async function applyOne(pcm: Pcm, op: AudioOp, stretch: Stretch, onProgress: (value: number) => void): Promise<Pcm> {
  switch (op.type) {
    case "trim": return trim(pcm, op);
    case "unsilence": {
      const spans = pausesIn(pcm, op.threshold ?? quietLevel(pcm), op.least, op.keep);
      return applyOne(pcm, { type: "remove", spans }, stretch, onProgress);
    }
    case "remove": return op.spans.length ? joinSpans(pcm, around(op.spans, secondsOf(pcm))) : pcm;
    case "fade": {
      const length = lengthOf(pcm);
      const fades = fitFades(op, secondsOf(pcm));
      const [rise, fall] = [Math.round(fades.in * pcm.rate), Math.round(fades.out * pcm.rate)];
      return each(pcm, (channel) => {
        const out = channel.slice();
        for (let i = 0; i < rise; i++) out[i]! *= fadeAt(op.shape, i / rise);
        for (let i = 0; i < Math.min(fall, length); i++) out[length - 1 - i]! *= fadeAt(op.shape, i / fall);
        return out;
      });
    }
    case "gain": return op.db ? limit(amplify(pcm, op.db)) : pcm;
    case "level": {
      const now = loudnessOf(pcm);
      return now === null ? pcm : limit(amplify(pcm, op.lufs - now), gainOf(-1));
    }
    case "peak": {
      const now = peakOf(pcm);
      return now ? amplify(pcm, op.db - decibelsOf(now)) : pcm;
    }
    case "stretch": return op.speed === 1 && !op.semitones ? pcm : limit(await stretch(pcm, op.speed, op.semitones, op.voice, onProgress));
    case "tape": {
      if (op.speed === 1) return pcm;
      const length = Math.max(1, Math.round(lengthOf(pcm) / op.speed));
      // No speed has more than four digits behind its point.
      return limit(each(pcm, (channel) => readAt(channel, Math.round(op.speed * 10000), 10000, length)));
    }
    case "reverse": return op.span ? reversePart(pcm, sampleAt(pcm, op.span.start), sampleAt(pcm, op.span.end)) : each(pcm, (channel) => channel.slice().reverse());
    case "mono": return pcm.channels.length === 1 ? pcm : toMono(pcm, op.from);
    case "swap": return { ...pcm, channels: [...pcm.channels].reverse() };
    case "stereo": return withChannels(pcm, 2);
    case "equalize": return op.bands.some(Boolean) ? equalize(pcm, op.bands) : pcm;
  }
}

export async function applyOps(pcm: Pcm, ops: readonly AudioOp[], stretch: Stretch, onProgress: (value: number) => void = () => {}): Promise<Pcm> {
  let now = pcm;
  for (const [i, op] of ops.entries()) {
    now = await applyOne(now, op, stretch, (part) => onProgress((i + part) / ops.length));
    onProgress((i + 1) / ops.length);
  }
  return now;
}
