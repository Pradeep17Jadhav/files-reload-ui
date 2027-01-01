import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { useFileState } from "../../components/hooks";
import { OptionGroup } from "../../components/layout";
import { NumberSlider, ResetButton, useEffects } from "../../components/audio/fields";
import { useSoundOutput } from "../../components/audio/output";
import { SoundStage } from "../../components/audio/SoundStage";
import { soundOut, useForgetSounds } from "../../components/audio/SoundTool";
import { TimeField } from "../../components/audio/TimeField";
import type { SoundEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { saveSound, type SoundPlan } from "../../workers/sound";
import type { ToolProps } from "../registry";
import { Lane, type Track } from "./Lane";

const t = TOOL.mixAudio;
const START: Track = { db: 0, at: 0, loop: false, in: 0, out: 0, duck: false, mute: false, solo: false };

/** Not remembered, since it belongs to these files. */
export default function MixAudio({ tool }: ToolProps) {
  const tracks = useFileState<Track>(() => START);
  const { value: { depth }, set: setDepth, reset } = useEffects({ depth: 12 });
  const format = useSoundOutput(tool.id);
  useForgetSounds();
  const heardOf = (entries: readonly SoundEntry[]) => {
    const alone = entries.some((entry) => tracks.of(entry).solo);
    return entries.filter((entry) => { const { mute, solo } = tracks.of(entry); return alone ? solo : !mute; });
  };
  const planOf = (entries: readonly SoundEntry[]): SoundPlan => {
    const heard = heardOf(entries);
    return {
      from: "layers",
      layers: (heard.length ? heard : entries).map((entry) => {
        const { db, at, loop, in: rise, out, duck } = tracks.of(entry);
        // Without any track there would be no time line to put them on.
        return { work: entry.work, db: heard.length ? db : -200, at, loop, in: rise, out, duck: duck ? depth : 0 };
      }),
    };
  };
  const change = (entry: SoundEntry, patch: Partial<Track>) => tracks.set(entry, (now) => ({ ...now, ...patch }));
  return (
    <Workspace<SoundEntry>
      tool={tool}
      runLabel={t.run}
      minFiles={2}
      settings={[tracks.all, depth, format.key]}
      blocked={({ ready }) => (heardOf(ready).length ? null : t.silent)}
      stage={({ ready, active, activate }) => {
        const heard = heardOf(ready);
        return (
          <SoundStage name={t.name} plan={planOf(ready)}
            lanes={({ length }) => ready.map((entry) => (
              <Lane key={entry.work.id} entry={entry} track={tracks.of(entry)} length={length} active={entry === active && ready.length > 1} silent={!heard.includes(entry)} onChange={(patch) => change(entry, patch)} onActivate={() => activate(entry.work.id)} />
            ))} />
        );
      }}
      options={({ active, ready }) => {
        const track = tracks.of(active);
        const set = (patch: Partial<Track>) => change(active, patch);
        return (
          <>
            <Text size="sm" tone="muted">{t.hint}</Text>
            <OptionGroup title={active.work.name}>
              <NumberSlider label={TOOL.changeVolume.db} min={-40} max={12} unit="dB" value={track.db} onChange={(db) => set({ db })} />
              <TimeField key={active.work.id} label={t.at} value={track.at} onChange={(at) => set({ at: Math.min(at, 36_000) })} />
              <NumberSlider label={T.sound.fadeIn} min={0} max={15} step={0.1} unit="s" value={track.in} onChange={(next) => set({ in: next })} />
              <NumberSlider label={T.sound.fadeOut} min={0} max={15} step={0.1} unit="s" value={track.out} onChange={(next) => set({ out: next })} />
              <Switch label={t.loop} checked={track.loop} onCheckedChange={(loop) => set({ loop })} />
              <Switch label={t.duck} helperText={t.duckHelp} checked={track.duck} onCheckedChange={(duck) => set({ duck })} />
              {track.duck && <NumberSlider label={t.depth} min={3} max={30} unit="dB" value={depth} onChange={(next) => setDepth({ depth: next })} />}
            </OptionGroup>
            {format.field({ files: ready, asOne: true })}
            <ResetButton changed={reset.changed || tracks.touched} run={() => { reset.run(); tracks.clear(); }} />
          </>
        );
      }}
      all={async (entries, run) => {
        const plan = planOf(entries);
        const output = format.bestOfAll(entries);
        return [soundOut(`${t.name}.${output.format}`, await saveSound(plan, output, null, run), output, plan)];
      }}
    />
  );
}
