import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { useDebounced, useFileState } from "../../components/hooks";
import { Shortcuts } from "../../components/Shortcuts";
import { NumberSlider, useEffects } from "../../components/audio/fields";
import { SoundTool } from "../../components/audio/SoundTool";
import { lengthOfAll } from "../../engines/audio/spans";
import { Task } from "../../components/Task";
import type { SoundEntry } from "../../components/workspace/entries";
import { formatTime } from "../../lib/format";
import { keyOf } from "../../lib/keyOf";
import { workKey } from "../../lib/workFiles";
import { TOOL } from "../../text/tools";
import { findSilences, type Silences } from "../../workers/sound";
import type { ToolProps } from "../registry";

const t = TOOL.removeSilence;
type Preset = keyof typeof t.presets;
/** In seconds. */
const PRESETS: Record<Preset, { least: number; keep: number }> = { gentle: { least: 1, keep: 0.5 }, normal: { least: 0.5, keep: 0.2 }, tight: { least: 0.3, keep: 0.1 } };
const NAMES = Object.keys(PRESETS) as Preset[];

/** `11.2 s`, or `1:02` when it is more than a minute. */
const short = (seconds: number): string => (seconds < 60 ? `${seconds.toFixed(1)} s` : formatTime(seconds));

export default function RemoveSilence({ tool }: ToolProps) {
  const { value: { auto, threshold, least, keep }, set, reset } = useEffects({ auto: true, threshold: -40, ...PRESETS.normal });
  /** The pauses of a file, and what they were looked for with. */
  const found = useFileState<(Silences & { key: string }) | null>(() => null);
  const search = { threshold: auto ? null : threshold, least, keep: Math.min(keep, least) };
  const key = keyOf(search);
  /** Each search ends the one before, so it waits until the slider rests. */
  const settled = useDebounced(key, 200) === key;
  const pausesOf = (entry: SoundEntry): Silences | null => { const known = found.of(entry); return known?.key === key ? known : null; };
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix="no-silence" settings={search} reset={reset}
      ops={(entry) => (pausesOf(entry)?.spans.length === 0 ? [] : [{ type: "unsilence", ...search }])}
      heard={() => []}
      background={({ ready }) => settled && ready.map((entry) => !pausesOf(entry) && (
        <Task key={`${workKey(entry.work)} ${key}`} run={(run) => findSilences(entry.work, search, run)}
          onAnswer={(answer) => found.set(entry, { key, ...("value" in answer ? answer.value : { threshold, spans: [] }) })} />
      ))}
      blocked={({ ready }) => (ready.some((entry) => !pausesOf(entry)) ? t.looking : ready.every((entry) => !pausesOf(entry)!.spans.length) ? t.none : null)}
      // While another level is looked for, the last answer stays in view.
      player={({ active }) => ({ removed: found.of(active)?.spans ?? [], busy: !pausesOf(active) })}
      options={({ active }) => {
        const pauses = pausesOf(active);
        return (
          <>
            <Text weight="semibold" role="status">{!pauses ? t.looking : pauses.spans.length ? t.found(pauses.spans.length, short(lengthOfAll(pauses.spans))) : ""}</Text>
            <Shortcuts label={t.how} selected={NAMES.filter((name) => PRESETS[name].least === least && PRESETS[name].keep === keep)} options={NAMES.map((value) => ({ value, label: t.presets[value] }))} onPress={(name) => set(PRESETS[name])} />
            <NumberSlider label={t.least} min={0.1} max={5} step={0.1} unit="s" value={least} onChange={(next) => set({ least: next })} />
            <NumberSlider label={t.keep} min={0} max={2} step={0.1} unit="s" value={keep} onChange={(next) => set({ keep: next })} />
            <Switch label={t.auto} checked={auto} {...(auto && pauses ? { helperText: t.level(pauses.threshold) } : {})} onCheckedChange={(next) => set({ auto: next, ...(next || !pauses ? {} : { threshold: pauses.threshold }) })} />
            {!auto && <NumberSlider label={t.threshold} min={-70} max={-15} unit="dB" value={threshold} onChange={(next) => set({ threshold: next })} />}
          </>
        );
      }} />
  );
}
