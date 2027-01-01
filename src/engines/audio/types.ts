import type { FileKind } from "../../lib/fileType";

/** Sound as plain numbers from -1 to 1, in one or two channels. */
export interface Pcm {
  rate: number;
  channels: Float32Array<ArrayBuffer>[];
}
export const lengthOf = ({ channels }: Pcm): number => channels[0]!.length;
export const secondsOf = (pcm: Pcm): number => lengthOf(pcm) / pcm.rate;

/** What can be written. */
export const SOUND_FORMATS = ["mp3", "m4a", "wav", "flac", "ogg"] as const;
export type SoundFormat = (typeof SOUND_FORMATS)[number];

/** A stretch of time, in seconds. */
export interface Span {
  start: number;
  end: number;
}

/** How a fade goes up. Going down is the same the other way round. */
export const FADE_SHAPES = ["smooth", "even", "slow", "fast"] as const;
export type FadeShape = (typeof FADE_SHAPES)[number];
export interface Fades {
  in: number;
  out: number;
  shape: FadeShape;
}

export type AudioOp =
  | ({ type: "trim" } & Span)
  /** Takes some parts out and joins what is left. */
  | { type: "remove"; spans: Span[] }
  /** Takes out every silence of at least `least` seconds, below `threshold` decibels, except for `keep` seconds of it. `null` finds the level by itself. */
  | { type: "unsilence"; threshold: number | null; least: number; keep: number }
  | ({ type: "fade" } & Fades)
  | { type: "gain"; db: number }
  /** Gives everything the same loudness, in LUFS. */
  | { type: "level"; lufs: number }
  /** Brings the highest peak to this many decibels. */
  | { type: "peak"; db: number }
  /** `voice` keeps a voice natural while its pitch moves. */
  | { type: "stretch"; speed: number; semitones: number; voice: boolean }
  /** Plays faster or slower, as a tape does. */
  | { type: "tape"; speed: number }
  /** All of it, or only a part. */
  | { type: "reverse"; span?: Span }
  | { type: "mono"; from: "both" | "left" | "right" }
  /** Left becomes right. */
  | { type: "swap" }
  /** The same sound on both sides. */
  | { type: "stereo" }
  /** In decibels, for the frequencies in `BANDS`. */
  | { type: "equalize"; bands: number[] };

export const BANDS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export interface SoundOutput {
  format: SoundFormat;
  /** In kbit/s. Without it, the best there is. */
  bitrate?: number;
  /** As many bytes as the file may have. */
  targetBytes?: number;
  /** For WAV and FLAC. */
  bits?: 16 | 24;
  /** Samples for each second. Without it, as many as there are. */
  rate?: number;
  channels?: 1 | 2;
}

export const TEXT_TAGS = ["title", "artist", "album", "albumArtist", "year", "genre", "track", "disc", "composer", "comment", "lyrics", "bpm", "key"] as const;
export type TextTag = (typeof TEXT_TAGS)[number];
export type Tags = Record<TextTag, string> & { cover: Blob | null };
export const NO_TAGS: Tags = { ...(Object.fromEntries(TEXT_TAGS.map((name) => [name, ""])) as Record<TextTag, string>), cover: null };
export const hasTags = (tags: Tags): boolean => tags.cover !== null || TEXT_TAGS.some((name) => tags[name] !== "");

/** What these details can be written into. */
export const hasRoomForTags = (kind: FileKind): boolean => SOUND_FORMATS.some((format) => format === kind);

/** One sound among others that play at the same time. */
export interface Layer {
  pcm: Pcm;
  db: number;
  /** When it begins, in seconds. */
  at: number;
  /** Starts again until everything else has ended. */
  loop: boolean;
  /** Seconds to come and to go. */
  in: number;
  out: number;
  /** Decibels to go down by while anything without this plays, such as music under a voice. */
  duck: number;
}

export interface Levels {
  /** In LUFS, or `null` for silence. */
  loudness: number | null;
  /** The highest peak, in decibels below the most there can be. */
  peak: number | null;
}

export interface SoundFacts extends Levels {
  /** Beats per minute, or `null` for a sound without a beat. */
  bpm: number | null;
  /** Such as `C major`, or `null` where no note stands out. */
  key: string | null;
  /** The same key as DJ programs write it, such as `8B`. */
  camelot: string | null;
}
