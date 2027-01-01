import { applyOps, join, levelsOf, mix, pausesIn, quietLevel, silencesIn, type Stretch } from "../engines/audio/dsp";
import { encodeSound } from "../engines/audio/encode";
import { copySound } from "../engines/audio/mp4";
import { readTags, roomFor, writeTags } from "../engines/audio/tags";
import { hasTags, type AudioOp, type Layer, type Pcm, type SoundOutput, type Span, type Tags } from "../engines/audio/types";
import { writeWav } from "../engines/audio/wav";
import type { InputKind } from "../lib/fileType";
import { serve } from "./serve";

/** The engine for speed and pitch is large, so it only comes when it is needed. */
const stretch: Stretch = async (...job) => (await import("../engines/audio/stretch")).stretch(...job);

/** How sound comes to be: from one file with edits, or from several. */
export type Recipe =
  | { from: "one"; pcm: Pcm; ops: AudioOp[] }
  /** `joins` is what is between one and the next, as in `placesOf`. */
  | { from: "row"; sounds: Pcm[]; joins: number[]; even: boolean }
  | { from: "layers"; layers: Layer[] };

async function make(recipe: Recipe, onProgress: (value: number) => void = () => {}): Promise<Pcm> {
  switch (recipe.from) {
    case "one": return applyOps(recipe.pcm, recipe.ops, stretch, onProgress);
    case "row": return join(recipe.even ? await Promise.all(recipe.sounds.map((pcm) => applyOps(pcm, [{ type: "level", lufs: -16 }], stretch))) : recipe.sounds, recipe.joins);
    case "layers": return mix(recipe.layers);
  }
}

/** Writes a sound with its details. When there has to be a limit, they count too, and a cover that leaves no room for the sound stays out. */
async function save(pcm: Pcm, output: SoundOutput, tags: Tags | null, onProgress: (value: number) => void): Promise<Blob> {
  if (!tags || !hasTags(tags)) return encodeSound(pcm, output, onProgress);
  const { format, targetBytes } = output;
  if (!targetBytes) return writeTags(await encodeSound(pcm, output, onProgress), format, tags);
  const room = targetBytes - roomFor(tags, format);
  if (tags.cover && room < targetBytes / 2) return save(pcm, output, { ...tags, cover: null }, onProgress);
  return writeTags(await encodeSound(pcm, { ...output, targetBytes: Math.max(1, room) }, onProgress), format, tags);
}

const jobs = serve({
  make: async (recipe: Recipe, { transfer }) => {
    const pcm = await make(recipe);
    // Both sides can be the same channel, and nothing can be moved twice.
    transfer([...new Set(pcm.channels.map(({ buffer }) => buffer))]);
    return pcm;
  },
  save: async ({ recipe, output, tags }: { recipe: Recipe; output: SoundOutput; tags: Tags | null }, { progress }) => {
    // Most edits are quick next to writing the file. Another speed or pitch takes about as long.
    const edits = recipe.from === "one" && recipe.ops.some(({ type }) => type === "stretch") ? 0.5 : 0.1;
    const pcm = await make(recipe, (value) => progress(value * edits));
    return save(pcm, output, tags, (value) => progress(edits + value * (1 - edits)));
  },
  /** Without any loss, for the next tool. */
  plain: async (recipe: Recipe) => writeWav(await make(recipe), 32),
  levels: async (recipe: Recipe) => levelsOf(await make(recipe)),
  /** Every silence, or with `keep` what to take out of them. Without a level it is found, and told. */
  silences: async ({ pcm, threshold, least, keep }: { pcm: Pcm; threshold: number | null; least: number; keep?: number | undefined }) => {
    const level = threshold ?? quietLevel(pcm);
    return { threshold: level, spans: keep === undefined ? silencesIn(pcm, level, least) : pausesIn(pcm, level, least, keep) };
  },
  copy: async ({ file, span }: { file: Blob; span: Span | null }, { progress }) => copySound(file, span, progress),
  facts: async (pcm: Pcm) => (await import("../engines/audio/analyze")).factsOf(pcm),
  readTags: ({ file, kind }: { file: Blob; kind: InputKind }) => readTags(file, kind),
  writeTags: ({ file, kind, tags }: { file: Blob; kind: InputKind; tags: Tags }) => writeTags(file, kind, tags),
});
export type AudioJobs = typeof jobs;
