import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { fadeAt, fitFades } from "../../engines/audio/dsp";
import { BANDS, secondsOf, type Fades, type Pcm, type Span } from "../../engines/audio/types";
import { clamp, sum } from "../../lib/numbers";
import { bufferOf } from "../../workers/sound";

/** One for the whole site, made when something is played first, since browsers only allow it after a press. */
let speakers: AudioContext | null = null;
let master: GainNode | null = null;
/** How loud it is played here. It never changes a file. */
let loud = 1;
/** How loud it was before it was turned off. */
let audible = 1;
const listeners = new Set<() => void>();

export const context = (): AudioContext => (speakers ??= new AudioContext());
function output(): GainNode {
  if (!master) {
    master = context().createGain();
    master.gain.value = loud ** 2;
    master.connect(context().destination);
  }
  return master;
}
/** How loud every player of the site is, from 0 to 1, how to change it, and how to turn the sound off and on again. */
export function useListeningVolume(): [number, (next: number) => void, () => void] {
  const value = useSyncExternalStore((changed) => { listeners.add(changed); return () => listeners.delete(changed); }, () => loud, () => 1);
  const set = (next: number) => {
    if (loud) audible = loud;
    loud = next;
    // The ear hears steps of a square as even.
    master?.gain.setTargetAtTime(next ** 2, context().currentTime, 0.01);
    listeners.forEach((changed) => changed());
  };
  return [value, set, () => set(loud ? 0 : audible)];
}

/** What is played of a sound. */
export interface Playing {
  /** The parts that are heard, in order. Everything between them is skipped. */
  parts: readonly Span[];
  /** Done to what is heard, where it is not in the sound already. */
  fades?: Fades | undefined;
  loop: boolean;
  /** An equalizer that changes at once, in decibels for each of `BANDS`. */
  bands?: readonly number[] | undefined;
}

export interface Player {
  playing: boolean;
  /** In seconds. */
  time: number;
  toggle(): void;
  seek(time: number): void;
  /** Plays only this part, once. */
  playPart(part: Span): void;
  /** The part that is played alone right now. */
  alone: Span | null;
}

/** The same filters as the engine has. */
function equalizer(speaker: AudioContext, bands: readonly number[]): BiquadFilterNode[] {
  return BANDS.map((frequency, i) => {
    const node = speaker.createBiquadFilter();
    node.type = i === 0 ? "lowshelf" : i === BANDS.length - 1 ? "highshelf" : "peaking";
    node.frequency.value = Math.min(frequency, speaker.sampleRate * 0.45);
    node.Q.value = 1.41;
    node.gain.value = bands[i]!;
    return node;
  });
}

interface Run {
  sources: AudioBufferSourceNode[];
  nodes: AudioNode[];
  filters: BiquadFilterNode[];
  /** When it began, by the clock of the speakers. */
  began: number;
  parts: Span[];
  /** It repeats by itself without a gap. */
  endless: boolean;
}

/** A little before what is played is heard, so that the first moments are not lost. */
const SOON = 0.02;
const EDGE = 0.004;

/** Plays a sound, or parts of it. Another version of the sound goes on at the same place. */
export function usePlayer(pcm: Pcm | null, { parts, fades, loop, bands }: Playing): Player {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [alone, setAlone] = useState<Span | null>(null);
  const length = pcm ? secondsOf(pcm) : 0;
  const state = useRef({ time: 0, run: null as Run | null, pcm, length, parts, fades, loop, bands, alone: null as Span | null });
  const now = state.current;
  const key = JSON.stringify([parts, fades, loop]);

  const stop = () => {
    const { run } = now;
    now.run = null;
    if (!run) return;
    for (const source of run.sources) { source.onended = null; source.stop(); }
    for (const node of [...run.sources, ...run.nodes]) node.disconnect();
  };
  /** The parts from a moment on. One that lies outside of all of them, before or after, is heard as it is. */
  const from = (at: number): Span[] => {
    if (now.alone) return [{ start: clamp(at, now.alone.start, now.alone.end), end: now.alone.end }];
    const rest = now.parts.filter(({ end }) => end > at + 0.005);
    const single = now.parts.length === 1 ? now.parts[0]! : null;
    if (single && (at < single.start - 0.005 || !rest.length)) return [{ start: at, end: at < single.start ? single.end : now.length }];
    return rest.map(({ start, end }) => ({ start: Math.max(start, at), end }));
  };
  const play = (at: number) => {
    stop();
    if (!now.pcm) return;
    const speaker = context();
    void speaker.resume();
    const list = from(at);
    if (!list.length) list.push({ start: 0, end: now.length });
    const buffer = bufferOf(now.pcm);
    const whole = !now.alone && now.parts.length === 1 && list[0]!.start >= now.parts[0]!.start ? now.parts[0]! : null;
    const faded = !now.alone && now.fades && (now.fades.in || now.fades.out) && !(now.parts.length === 1 && !whole) ? now.fades : null;
    const endless = !!(now.loop && whole && !faded);
    const began = speaker.currentTime + SOON;
    const end = speaker.createGain();
    const filters = now.bands ? equalizer(speaker, now.bands) : [];
    const chain: AudioNode[] = [...filters, end];
    chain.forEach((node, i) => node.connect(chain[i + 1] ?? output()));
    let when = began;
    const nodes: AudioNode[] = [...chain];
    const sources = list.map(({ start, end: stopAt }, i) => {
      const source = speaker.createBufferSource();
      source.buffer = buffer;
      const size = Math.max(0.01, stopAt - start);
      if (list.length === 1) source.connect(chain[0]!);
      else {
        // Where a part was skipped, nothing should click.
        const edge = speaker.createGain();
        if (i) { edge.gain.setValueAtTime(0, when); edge.gain.linearRampToValueAtTime(1, when + EDGE); }
        if (i < list.length - 1 && size > EDGE * 3) { edge.gain.setValueAtTime(1, when + size - EDGE); edge.gain.linearRampToValueAtTime(0, when + size); }
        source.connect(edge).connect(chain[0]!);
        nodes.push(edge);
      }
      if (endless) {
        source.loop = true;
        source.loopStart = whole!.start;
        source.loopEnd = whole!.end;
        source.start(when, start);
      } else source.start(when, start, size);
      when += size;
      return source;
    });
    if (faded) {
      const total = sum(now.parts.map((part) => part.end - part.start));
      const { in: rise, out: fall, shape } = fitFades(faded, total);
      const over = total - (when - began);
      const curve = (first: number, last: number, loudness: (at: number) => number) => {
        if (last - first < 0.01) return;
        const values = Float32Array.from({ length: 256 }, (_, i) => loudness(first + ((last - first) * i) / 255));
        end.gain.setValueCurveAtTime(values, began + first - over, last - first);
      };
      // Both ends stay a moment away from what comes next. Curves that touch can overlap by a rounding error, and then nothing plays.
      if (over < rise) curve(over, rise - 0.001, (place) => fadeAt(shape, place / rise));
      if (fall) curve(Math.max(over, total - fall), total - 0.001, (place) => fadeAt(shape, (total - place) / fall));
    }
    sources.at(-1)!.onended = () => {
      now.run = null;
      if (now.loop && !now.alone) return play(now.parts[0]?.start ?? 0);
      const back = now.alone?.start ?? now.parts[0]?.start ?? 0;
      now.alone = null;
      setAlone(null);
      setPlaying(false);
      now.time = back;
      setTime(back);
    };
    now.run = { sources, nodes, filters, began, parts: list, endless };
    now.time = list[0]!.start;
    setPlaying(true);
  };
  const place = (): number => {
    const { run } = now;
    if (!run) return now.time;
    let gone = Math.max(0, context().currentTime - run.began);
    const first = run.parts[0]!;
    if (run.endless) {
      const { start, end } = now.parts[0]!;
      return start + ((first.start - start + gone) % Math.max(0.01, end - start));
    }
    for (const { start, end } of run.parts) {
      if (gone < end - start) return start + gone;
      gone -= end - start;
    }
    return run.parts.at(-1)!.end;
  };
  const pause = () => {
    now.time = place();
    stop();
    setPlaying(false);
    setTime(now.time);
  };
  const forgetAlone = () => { now.alone = null; setAlone(null); };

  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function tick() {
      setTime(place());
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    if (now.pcm === pcm) return;
    const portion = now.length ? place() / now.length : 0;
    const running = !!now.run;
    // The same place in a sound of another length. An edit that keeps the length keeps the very moment.
    const next = portion * length;
    forgetAlone();
    Object.assign(now, { pcm, length, parts, fades, loop });
    if (running && pcm) play(next);
    else { stop(); setPlaying(false); now.time = next; }
    setTime(next);
  }, [pcm]);

  useEffect(() => {
    const before = now.parts;
    Object.assign(now, { parts, fades, loop });
    const moved = JSON.stringify(before) !== JSON.stringify(parts);
    if (now.run && !now.alone) {
      const at = place();
      const inside = parts.some(({ start, end }) => at >= start && at < end);
      play(inside ? at : (parts.find(({ start }) => start >= at) ?? parts[0])?.start ?? 0);
    } else if (!now.run && moved && parts.length === 1) {
      now.time = parts[0]!.start;
      setTime(now.time);
    }
  }, [key]);

  useEffect(() => {
    const had = !!now.bands;
    now.bands = bands;
    if (!now.run) return;
    if (had && bands) now.run.filters.forEach((node, i) => node.gain.setTargetAtTime(bands[i]!, context().currentTime, 0.02));
    else if (had !== !!bands) play(place());
  }, [JSON.stringify(bands)]);

  useEffect(() => stop, []);

  return {
    playing,
    time: Math.min(time, length),
    alone,
    toggle: () => {
      if (now.run) return pause();
      play(now.time >= now.length - 0.01 ? (now.parts[0]?.start ?? 0) : now.time);
    },
    seek: (to) => {
      const next = clamp(to, 0, now.length);
      if (now.alone && (next < now.alone.start || next > now.alone.end)) forgetAlone();
      setTime(next);
      if (now.run) play(Math.min(next, now.length - 0.01));
      else now.time = next;
    },
    playPart: (part) => {
      now.alone = part;
      setAlone(part);
      play(part.start);
    },
  };
}
