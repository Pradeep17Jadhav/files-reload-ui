import { toStereo, trim } from "../engines/audio/dsp";
import { kbitsOf, probe } from "../engines/audio/probe";
import { hasTags, lengthOf, type AudioOp, type Layer, type Levels, type Pcm, type SoundFacts, type SoundOutput, type Span, type Tags } from "../engines/audio/types";
import { AppError } from "../lib/errors";
import { Cache } from "../lib/cache";
import { keyOf } from "../lib/keyOf";
import { soundTrackOf } from "../engines/audio/mp4";
import { isVideo, type InputKind } from "../lib/fileType";
import { mostSeconds } from "../lib/limits";
import { makeWorkFile, workKey, type WorkFile } from "../lib/workFiles";
import type { AudioJobs, Recipe } from "./audio.worker";
import { WorkerPool, type RunOptions } from "./pool";

/** The way from the page to the sound engine. Only loaded with the first sound. */

const worker = () => new Worker(new URL("./audio.worker.ts", import.meta.url), { type: "module", name: "audio" });
const pool = new WorkerPool<AudioJobs>(worker, () => (window.matchMedia("(pointer: coarse)").matches ? 1 : 2));
/** What is listened to while choices change, apart from the files that are saved. */
const previewPool = new WorkerPool<AudioJobs>(worker, () => 1);

const bytesOf = ({ channels }: Pcm) => channels.length * channels[0]!.length * 4;
/** Many short sounds or a few long ones. What one takes is counted up to a quarter of the room, so that the one that is worked on always stays. */
const ROOM = 2_000_000_000;
const opened = new Cache<Promise<Pcm>>(100, ROOM);
const made = new Cache<Pcm>(4, 3_000_000_000);
export const forgetSounds = (): void => { opened.clear(); made.clear(); };

/** What a player needs. It is a copy, since Firefox takes the samples away from everybody else once they are played. */
const buffers = new WeakMap<Pcm, AudioBuffer>();
export function bufferOf(pcm: Pcm): AudioBuffer {
  let buffer = buffers.get(pcm);
  if (!buffer) {
    buffer = new AudioBuffer({ length: lengthOf(pcm), numberOfChannels: pcm.channels.length, sampleRate: pcm.rate });
    pcm.channels.forEach((channel, i) => buffer!.copyToChannel(channel, i));
    buffers.set(pcm, buffer);
  }
  return buffer;
}

/** A few at a time, since opened sound takes much more memory than its file. */
let opening: Promise<unknown>[] = [Promise.resolve(), Promise.resolve()];
function decode(work: WorkFile): Promise<Pcm> {
  const [first, ...rest] = opening as [Promise<unknown>, ...Promise<unknown>[]];
  const mine = first.then(() => decodeNow(work));
  opening = [...rest, mine.catch(() => null)];
  return mine;
}

/** Of a large video only its sound is read, since a browser needs what it opens in its memory as a whole. */
const LARGE_VIDEO = 30_000_000;
const onlySound = async (file: Blob, kind: InputKind): Promise<Blob> => (await import("./video")).cutVideo(file, kind, { span: null, picture: false, sound: true });

async function decodeNow({ best, file, kind }: WorkFile): Promise<Pcm> {
  if (typeof OfflineAudioContext === "undefined") throw new AppError("old-browser");
  const source = best ?? (isVideo(kind) && file.size > LARGE_VIDEO ? await onlySound(file, kind) : file);
  const { rate } = await probe(source, best ? "wav" : kind);
  let buffer: AudioBuffer;
  const data = await source.arrayBuffer().catch(() => { throw new AppError("memory"); });
  try {
    buffer = await new OfflineAudioContext(2, 1, rate).decodeAudioData(data);
  } catch {
    // A video without sound, a file that is broken, and one that is too long all look the same from here.
    throw new AppError(source.size > 400_000_000 ? "memory" : ["mp4", "mov", "webm"].includes(kind) ? "no-sound" : "damaged");
  }
  return { rate: buffer.sampleRate, channels: toStereo(Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))) };
}

/** The sound of a file, from the original if it was edited just before. */
export async function openSound(work: WorkFile): Promise<Pcm> {
  const key = workKey(work);
  const known = opened.get(key);
  if (known) return known;
  const loading = decode(work);
  // Its size is known later. Until then, nobody else should open it too.
  opened.set(key, loading, 0);
  const pcm = await loading.catch((error: unknown) => { opened.set(key, loading, Infinity); throw error; });
  // The page can have gone on to another tool in the meantime.
  if (opened.get(key) === loading) opened.set(key, loading, Math.min(bytesOf(pcm), ROOM / 4));
  return pcm;
}

export interface SoundInfo {
  seconds: number;
  rate: number;
  channels: number;
  /** What it takes to save it without loss. */
  bits: 16 | 24;
  /** On average, in a file with loss. */
  kbits: number | null;
  /** The sound of this video can be saved as it is. */
  copies: boolean;
  tags: Tags;
  /** Too long to open, so it can only be copied. */
  closed?: true;
}
/** How long the sound of a video is, from what its file says. 0 when it does not. */
async function secondsOf({ file, kind }: WorkFile): Promise<number> {
  if (kind === "webm") return (await import("./video")).inspectVideo(file, kind).then(({ seconds }) => seconds, () => 0);
  return (await soundTrackOf(file))?.seconds ?? 0;
}
/** `copies` when the tool can do without opening a long one. */
export async function inspectSound(work: WorkFile, copies = false): Promise<SoundInfo> {
  if (isVideo(work.kind) && !work.best) {
    const seconds = await secondsOf(work);
    if (seconds > mostSeconds()) {
      const facts = copies ? await probe(work.file, work.kind) : null;
      if (!facts?.copies) throw new AppError("long-video");
      return { seconds, rate: facts.rate, channels: 2, bits: 16, kbits: null, copies: true, closed: true, tags: await pool.run("readTags", { file: work.file, kind: work.kind }) };
    }
  }
  const [pcm, facts, fineness, tags] = await Promise.all([openSound(work), probe(work.file, work.kind), work.best ? probe(work.best, "wav") : null, pool.run("readTags", { file: work.file, kind: work.kind })]);
  if (!lengthOf(pcm)) throw new AppError("empty");
  const seconds = lengthOf(pcm) / pcm.rate;
  return {
    seconds, rate: pcm.rate, channels: pcm.channels.length, tags,
    // OGG keeps its cover as text between the sound, where it takes a third more.
    kbits: kbitsOf(facts, seconds, work.kind === "ogg" ? ((tags.cover?.size ?? 0) * 4) / 3 : 0),
    copies: facts.copies && work.kind !== "m4a" && !work.best,
    bits: (fineness ?? facts).bits > 16 ? 24 : 16,
  };
}

/** The sound in a finished file, read back from it. */
export const hearSound = (blob: Blob, kind: InputKind): Promise<Pcm> => decode(makeWorkFile("", blob, kind));

/** What to make, with files in the place of their sound. */
export type SoundPlan =
  | { from: "one"; work: WorkFile; ops: AudioOp[] }
  | { from: "row"; works: WorkFile[]; spans: (Span | null)[]; joins: number[]; even: boolean }
  | { from: "layers"; layers: (Omit<Layer, "pcm"> & { work: WorkFile })[] };

/** A part is cut out here, so that only this part goes to the worker. */
async function toRecipe(plan: SoundPlan): Promise<Recipe> {
  switch (plan.from) {
    case "one": {
      const pcm = await openSound(plan.work);
      const [first, ...rest] = plan.ops;
      return first?.type === "trim" ? { from: "one", pcm: trim(pcm, first), ops: rest } : { from: "one", pcm, ops: plan.ops };
    }
    case "row": {
      const { works, spans, ...rest } = plan;
      return { ...rest, sounds: await Promise.all(works.map(async (work, i) => { const pcm = await openSound(work); return spans[i] ? trim(pcm, spans[i]) : pcm; })) };
    }
    case "layers": return { from: "layers", layers: await Promise.all(plan.layers.map(async ({ work, ...rest }) => ({ ...rest, pcm: await openSound(work) }))) };
  }
}
export const planKey = (plan: SoundPlan): string => keyOf(
  plan.from === "one" ? [workKey(plan.work), plan.ops]
    : plan.from === "row" ? [plan.works.map(workKey), plan.spans, plan.joins, plan.even]
    : plan.layers.map(({ work, ...rest }) => [workKey(work), rest]));

/** The sound as it will be, to listen to. */
export async function makeSound(plan: SoundPlan, run: RunOptions): Promise<Pcm> {
  if (plan.from === "one" && !plan.ops.length) return openSound(plan.work);
  const key = planKey(plan);
  const known = made.get(key);
  if (known) return known;
  const pcm = await previewPool.run("make", await toRecipe(plan), run);
  made.set(key, pcm, bytesOf(pcm));
  return pcm;
}

export const saveSound = async (plan: SoundPlan, output: SoundOutput, tags: Tags | null, run: RunOptions): Promise<Blob> =>
  pool.run("save", { recipe: await toRecipe(plan), output, tags }, run);
export const plainSound = async (plan: SoundPlan): Promise<Blob> => pool.run("plain", await toRecipe(plan));

export interface Silences {
  /** The level they are below, in decibels. */
  threshold: number;
  spans: Span[];
}
export const findSilences = async (work: WorkFile, search: { threshold: number | null; least: number; keep?: number }, run: RunOptions = {}): Promise<Silences> =>
  previewPool.run("silences", { pcm: await openSound(work), ...search }, run);
/** How loud a sound will be. */
export const findLevels = async (plan: SoundPlan, run: RunOptions = {}): Promise<Levels> => previewPool.run("levels", await toRecipe(plan), run);
/** The sound of a video as it is, with its details. */
export async function copyOut(work: WorkFile, span: Span | null, tags: Tags, run: RunOptions): Promise<Blob> {
  const blob = await pool.run("copy", { file: work.file, span }, run);
  return hasTags(tags) ? pool.run("writeTags", { file: blob, kind: "m4a", tags }, run) : blob;
}
export const findFacts = async (work: WorkFile, run: RunOptions = {}): Promise<SoundFacts> => pool.run("facts", await openSound(work), run);
export const saveTags = ({ file, kind }: WorkFile, tags: Tags, run: RunOptions): Promise<Blob> => pool.run("writeTags", { file, kind, tags }, run);
