import { useEffect, useState } from "react";
import { Text } from "uireload/components/text";
import { SOUND_FORMATS, type SoundFormat, type SoundOutput } from "../../engines/audio/types";
import type { InputKind } from "../../lib/fileType";
import { T } from "../../text/en";
import { ChoiceList } from "../fields";
import { useSettings } from "../hooks";
import type { SoundEntry } from "../workspace/entries";

const t = T.sound;

let asked: Promise<number[]> | undefined;
/** The rates at which this browser can write M4A, in kbit/s. None in Firefox, and `null` until it is known. */
function useM4aRates(): readonly number[] | null {
  const [rates, setRates] = useState<readonly number[] | null>(null);
  useEffect(() => {
    asked ??= import("../../engines/audio/encode").then(({ m4aRates }) => m4aRates());
    void asked.then(setRates, () => setRates([]));
  }, []);
  return rates;
}
/** Whether this browser can write M4A. Until it is known, it is taken for granted. */
export const useM4a = (): boolean => useM4aRates()?.length !== 0;

/** The format closest to that of a file. */
const LIKE: Partial<Record<InputKind, SoundFormat>> = { mp3: "mp3", wav: "wav", flac: "flac", ogg: "ogg", webm: "ogg", m4a: "m4a", aac: "m4a", mp4: "m4a", mov: "m4a" };
export const isLossless = (format: SoundFormat): boolean => format === "wav" || format === "flac";

/** What people can choose, in kbit/s. */
const QUALITIES = [320, 256, 192, 160, 128, 96, 64] as const;
/** Every step that is used when nobody chose. */
const STEPS = [32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];

/** As many kbit/s as a file deserves: what it had, since more cannot make it better. Without loss before, what most ears cannot tell from it. */
export function fairKbits({ work, sound }: SoundEntry, format: SoundFormat, channels = sound.channels): number {
  const usual = channels === 1 ? 128 : 192;
  if (!sound.kbits) return usual;
  const had = channels < sound.channels ? sound.kbits / 2 : channels > sound.channels ? sound.kbits * 1.5 : sound.kbits;
  // Files with a changing rate lie a little above or below a step.
  const step = STEPS.find((value) => value >= had * 0.96) ?? 320;
  return Math.max(step, channels > 1 ? 64 : 32, LIKE[work.kind] === format ? 0 : channels === 1 ? 96 : 128);
}

interface Options {
  /** Those that can be chosen. */
  formats?: readonly SoundFormat[];
  /** Leaves out "Same as original", for a tool that is about the format. */
  mustChoose?: boolean;
  /** Instead of a format that is not in `formats`. */
  otherwise?: SoundFormat;
  /** Leaves out the quality, for a tool that is about it. */
  plain?: boolean;
  /** For speech, where fewer are enough. */
  usual?: number;
}

/** What the results of some files have in common, for the words on the choices. */
interface Shown {
  files: readonly SoundEntry[];
  /** How many channels they will have, when that changes. */
  channels?: number | undefined;
  /** They become one file. */
  asOne?: boolean;
}

/** The format and the quality that results are saved in, remembered for each tool. */
export function useSoundOutput(id: string, { formats = SOUND_FORMATS, mustChoose = false, otherwise = "mp3", plain = false, usual }: Options = {}) {
  const [saved, set] = useSettings<{ format: SoundFormat | "same"; kbits: number }>(`${id}-output`, { format: mustChoose ? otherwise : "same", kbits: 0 });
  const rates = useM4aRates();
  const m4a = rates?.length !== 0;
  const usable = formats.filter((format) => format !== "m4a" || m4a);
  const format = saved.format === "same" ? (mustChoose ? otherwise : "same") : usable.includes(saved.format) ? saved.format : mustChoose ? otherwise : "same";
  /** 0 finds it by itself. */
  const kbits = plain || !QUALITIES.some((value) => value === saved.kbits) ? 0 : saved.kbits;
  const of = (kind: InputKind): SoundFormat => {
    const wanted = format === "same" ? LIKE[kind] ?? otherwise : format;
    return usable.includes(wanted) ? wanted : otherwise;
  };
  const kbitsOf = (entry: SoundEntry, channels?: number) => usual ?? fairKbits(entry, of(entry.work.kind), channels);
  /** The nearest rate that can be written and is not lower. Only M4A lacks some of them. */
  const possible = (made: SoundFormat, wanted: number): number => (made === "m4a" && rates?.length ? rates.find((rate) => rate >= wanted) ?? rates.at(-1)! : wanted);
  const best = (entry: SoundEntry, channels?: number): SoundOutput => {
    const made = of(entry.work.kind);
    return { format: made, bits: entry.sound.bits, ...(isLossless(made) ? {} : { bitrate: possible(made, kbits || kbitsOf(entry, channels)) }) };
  };
  /** For one file out of several: in the format of the first, and as good as the best of them. */
  const bestOfAll = (entries: readonly SoundEntry[]): SoundOutput => {
    const made = of(entries[0]!.work.kind);
    const channels = Math.max(...entries.map(({ sound }) => sound.channels));
    return {
      format: made, bits: entries.some(({ sound }) => sound.bits === 24) ? 24 : 16,
      ...(isLossless(made) ? {} : { bitrate: possible(made, kbits || Math.max(...entries.map((entry) => fairKbits(entry, made, channels)))) }),
    };
  };
  /** `MP3, 128 kbit/s`, when it is the same for all. People should not have to guess what "Same as original" is. */
  const wordsFor = ({ files, channels, asOne }: Shown): string => {
    const all = new Set((asOne ? [bestOfAll(files)] : files.map((entry) => best(entry, channels))).map(({ format: made, bitrate }) => {
      return bitrate && !plain ? t.inKbits(t.formats[made], bitrate) : t.formats[made];
    }));
    return all.size === 1 ? [...all][0]! : "";
  };
  return {
    /** For what makes results out of date. */
    key: [format, kbits, rates],
    of,
    best,
    bestOfAll,
    /** The lowest rate that can be written for a file of this kind, in kbit/s. */
    least: (kind: InputKind): number => (of(kind) === "m4a" ? rates?.[0] ?? 0 : 0),
    /** Saves something else than what came, even without an edit. */
    changes: ({ work }: SoundEntry) => kbits > 0 || of(work.kind) !== work.kind,
    lossy: (files: readonly SoundEntry[]) => files.some(({ work }) => !isLossless(of(work.kind))),
    field: (shown: Shown) => {
      const words = wordsFor(shown);
      return (
        <>
          <ChoiceList label={T.output.format} value={format} onChange={(next) => set({ format: next })}
            options={[...(mustChoose ? [] : [{ value: "same" as const, label: T.output.same }]), ...usable.map((value) => ({ value, label: t.formats[value] }))]} />
          {!plain && shown.files.some(({ work }) => !isLossless(of(work.kind))) && (
            <ChoiceList label={T.output.quality} value={kbits} onChange={(next) => set({ kbits: next })}
              options={[{ value: 0, label: t.auto }, ...QUALITIES.map((value) => ({ value: value as number, label: t.kbits(value) }))]} />
          )}
          {words && <Text size="sm" tone="muted" className="saved-as">{t.savedAs(words)}</Text>}
        </>
      );
    },
  };
}
export type OutputChoice = ReturnType<typeof useSoundOutput>;
