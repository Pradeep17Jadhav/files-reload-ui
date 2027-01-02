import { Switch } from "uireload/components/switch";
import { ChoiceRadios } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { Shortcuts } from "../../components/Shortcuts";
import { useSoundOutput } from "../../components/audio/output";
import { SoundTool } from "../../components/audio/SoundTool";
import { TargetSize, type TargetSettings } from "../../components/TargetSize";
import type { SoundEntry } from "../../components/workspace/entries";
import { formatBytes } from "../../lib/format";
import { sum } from "../../lib/numbers";
import { AUDIO_LIMITS, toBytes } from "../../lib/presets";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.compressAudio;
const RATES = [192, 128, 96, 64, 48, 32] as const;
const DEFAULTS: TargetSettings & { bitrate: number; mono: boolean } = { mode: "quality", size: 5, unit: "MB", bitrate: 128, mono: false };
/** What suits most of a kind. */
const KINDS = { music: { bitrate: 128, mono: false }, voice: { bitrate: 64, mono: true } };
type Kind = keyof typeof KINDS;

export default function CompressAudio({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { mode, size, unit, bitrate, mono } = settings;
  const target = mode === "target";
  const format = useSoundOutput(tool.id, { formats: ["mp3", "m4a", "ogg"], plain: true });
  /** A rate that makes none of the files smaller is no choice. */
  const isUseful = (files: readonly SoundEntry[], rate: number) => files.some(({ sound }) => !sound.kbits || rate < sound.kbits * 0.96);
  const canWrite = (files: readonly SoundEntry[], rate: number) => files.some(({ work }) => rate >= format.least(work.kind));
  /** The chosen rate, or the next one that makes this file smaller. */
  const rateFor = (files: readonly SoundEntry[]) => RATES.find((rate) => rate <= bitrate && isUseful(files, rate) && canWrite(files, rate)) ?? RATES.filter((rate) => canWrite(files, rate)).at(-1) ?? 32;
  const goesMono = ({ work }: SoundEntry, rate: number) => mono || (rate < 64 && format.of(work.kind) === "mp3");
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix="compressed" settings={settings} free compareSize onlySmaller format={format}
      blocked={() => (target && !size ? T.compress.limit : null)}
      reset={{ changed: Object.keys(DEFAULTS).some((name) => settings[name as keyof typeof DEFAULTS] !== DEFAULTS[name as keyof typeof DEFAULTS]), run: () => set(DEFAULTS) }}
      adjust={(output, entry) => ({ ...output, ...(mono ? { channels: 1 } : {}), ...(target ? { targetBytes: toBytes(size!, unit) } : { bitrate: rateFor([entry]) }) })}
      options={({ ready }) => (
        <>
          <TargetSize limits={AUDIO_LIMITS} settings={settings} onChange={set} />
          {!target && (
            <>
              <Shortcuts<Kind> label={t.kinds} selected={(Object.keys(KINDS) as Kind[]).filter((kind) => KINDS[kind].bitrate === bitrate && KINDS[kind].mono === mono)} options={[{ value: "music", label: t.music }, { value: "voice", label: t.voice }]} onPress={(kind) => set(KINDS[kind])} />
              <div className="rates"><ChoiceRadios label={T.output.quality} value={rateFor(ready)} onChange={(next) => set({ bitrate: next })}
                options={RATES.map((value) => {
                  const about = formatBytes(sum(ready.map(({ sound }) => (sound.seconds * value * 1000) / 8)));
                  return isUseful(ready, value) && canWrite(ready, value)
                    ? { value, label: t.rates[value], description: !mono && ready.some((entry) => entry.sound.channels > 1 && goesMono(entry, value)) ? t.aboutMono(about) : t.about(about) }
                    : { value, label: t.rates[value], description: canWrite(ready, value) ? t.more : t.tooLow, disabled: true };
                })} /></div>
            </>
          )}
          <Switch label={t.mono} checked={mono} onCheckedChange={(next) => set({ mono: next })} />
        </>
      )} />
  );
}
