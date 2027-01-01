import { levelsOf, resample, withChannels } from "./dsp";
import type { Pcm, SoundFacts } from "./types";

/** Finds the beat and the key of music. */

const RATE = 11025;

/** The strength of each tone in some samples, by the fast Fourier transform. The answer is only good until the next one. */
function spectrum(size: number): (samples: Float32Array, at: number) => Float32Array {
  const window = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
  const cos = Float64Array.from({ length: size / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / size));
  const sin = Float64Array.from({ length: size / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / size));
  const bits = Math.log2(size);
  const turned = Uint32Array.from({ length: size }, (_, i) => { let out = 0; for (let b = 0; b < bits; b++) out |= ((i >> b) & 1) << (bits - 1 - b); return out; });
  const [re, im, strengths] = [new Float64Array(size), new Float64Array(size), new Float32Array(size / 2)];
  return (samples, at) => {
    for (let i = 0; i < size; i++) re[turned[i]!] = (samples[at + i] ?? 0) * window[i]!;
    im.fill(0);
    for (let half = 1; half < size; half *= 2) {
      const step = size / (half * 2);
      for (let start = 0; start < size; start += half * 2) {
        for (let k = 0; k < half; k++) {
          const c = cos[k * step]!;
          const s = -sin[k * step]!;
          const a = start + k;
          const b = a + half;
          const x = re[b]! * c - im[b]! * s;
          const y = re[b]! * s + im[b]! * c;
          re[b] = re[a]! - x;
          im[b] = im[a]! - y;
          re[a]! += x;
          im[a]! += y;
        }
      }
    }
    for (let i = 0; i < strengths.length; i++) strengths[i] = Math.sqrt(re[i]! * re[i]! + im[i]! * im[i]!);
    return strengths;
  };
}

/** How much new sound begins at each moment. */
function beginnings(samples: Float32Array, hop: number): Float32Array {
  const size = 512;
  const look = spectrum(size);
  const count = Math.max(0, Math.floor((samples.length - size) / hop));
  const out = new Float32Array(count);
  const before = new Float32Array(size / 2);
  for (let i = 0; i < count; i++) {
    const tones = look(samples, i * hop);
    let sum = 0;
    for (let k = 1; k < tones.length; k++) {
      const now = Math.log1p(tones[k]! * 10);
      sum += Math.max(0, now - before[k]!);
      before[k] = now;
    }
    out[i] = i ? sum : 0;
  }
  // Only what stands out from its surroundings counts.
  const wide = Math.round(RATE / hop / 2);
  let sum = 0;
  const sums = new Float64Array(count + 1);
  for (let i = 0; i < count; i++) sums[i + 1] = sum += out[i]!;
  return out.map((value, i) => { const [a, b] = [Math.max(0, i - wide), Math.min(count, i + wide)]; return Math.max(0, value - (sums[b]! - sums[a]!) / (b - a)); });
}

export function beatOf(samples: Float32Array): number | null {
  const hop = 64;
  const starts = beginnings(samples, hop);
  const second = RATE / hop;
  if (starts.length < second * 4) return null;
  const same = (lag: number) => { let sum = 0; for (let i = 0; i + lag < starts.length; i++) sum += starts[i]! * starts[i + lag]!; return sum / (starts.length - lag); };
  const longest = Math.min(starts.length - 1, Math.ceil(second * 8) + 2);
  const likeness = Float64Array.from({ length: longest + 1 }, (_, lag) => (lag ? same(lag) : 0));
  const mean = starts.reduce((sum, value) => sum + value, 0) / starts.length;
  const usual = mean * mean;
  const at = (lag: number) => { const low = Math.floor(lag); return low + 1 > longest ? usual : likeness[low]! + (likeness[low + 1]! - likeness[low]!) * (lag - low); };
  let best = { bpm: 0, score: 0, plain: 0 };
  for (let bpm = 60; bpm <= 200; bpm += 0.1) {
    const lag = (60 / bpm) * second;
    let [sum, count] = [0, 0];
    for (let n = 1; n <= 8 && lag * n < longest; n++, count++) sum += at(lag * n) - usual;
    const plain = sum / Math.max(1, count);
    // Twice and half as fast fit nearly as well. People tap at about 120.
    const score = plain * Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);
    if (score > best.score) best = { bpm, score, plain };
  }
  return best.plain > usual * 0.15 ? Math.round(best.bpm * 10) / 10 : null;
}

const NOTES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
/** `E♭ minor` as song details have it: `Ebm`. */
export const shortKey = (key: string): string => key.replace("♯", "#").replace("♭", "b").replace(" major", "").replace(" minor", "m");
/** The name of a key after it was moved by some semitones. */
export function movedKey(key: string, semitones: number): string {
  const [note, kind] = key.split(" ") as [string, string];
  return `${NOTES[(((NOTES.indexOf(note) + semitones) % 12) + 12) % 12]!} ${kind}`;
}
/** How well each note fits a key, from tests with listeners (Krumhansl and Kessler). */
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function likeness(a: readonly number[], b: readonly number[]): number {
  const mean = (list: readonly number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
  const [ma, mb] = [mean(a), mean(b)];
  let [top, left, right] = [0, 0, 0];
  a.forEach((value, i) => { const [x, y] = [value - ma, b[i]! - mb]; top += x * y; left += x * x; right += y * y; });
  return left && right ? top / Math.sqrt(left * right) : 0;
}

export function keyOfMusic(samples: Float32Array): { key: string; camelot: string } | null {
  const size = 8192;
  const look = spectrum(size);
  const notes = new Array<number>(12).fill(0);
  for (let at = 0; at + size <= samples.length; at += size / 2) {
    const tones = look(samples, at);
    for (let k = 2; k < tones.length - 1; k++) {
      const frequency = (k * RATE) / size;
      if (frequency < 60 || frequency > 2000 || tones[k]! < tones[k - 1]! || tones[k]! < tones[k + 1]!) continue;
      const note = 12 * Math.log2(frequency / 440) + 69;
      notes[((Math.round(note) % 12) + 12) % 12]! += Math.sqrt(tones[k]!) * (1 - Math.abs(note - Math.round(note)));
    }
  }
  if (!notes.some(Boolean)) return null;
  let best = { score: 0, note: 0, major: true };
  for (let note = 0; note < 12; note++) {
    const turned = notes.map((_, i) => notes[(i + note) % 12]!);
    for (const major of [true, false]) {
      const score = likeness(turned, major ? MAJOR : MINOR);
      if (score > best.score) best = { score, note, major };
    }
  }
  if (best.score < 0.4) return null;
  // Keys that are five notes apart are neighbors on the wheel. C major is 8B, and A minor is 8A.
  const place = (((best.major ? best.note : best.note + 3) * 7 + 7) % 12) + 1;
  return { key: `${NOTES[best.note]!} ${best.major ? "major" : "minor"}`, camelot: `${place}${best.major ? "B" : "A"}` };
}

export function factsOf(pcm: Pcm): SoundFacts {
  const samples = resample(withChannels(pcm, 1), RATE).channels[0]!;
  const key = keyOfMusic(samples);
  return { bpm: beatOf(samples), key: key?.key ?? null, camelot: key?.camelot ?? null, ...levelsOf(pcm) };
}
