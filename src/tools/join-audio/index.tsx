import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { ChoiceList, choicesOf } from "../../components/fields";
import { useFileState } from "../../components/hooks";
import { OptionGroup } from "../../components/layout";
import { NumberSlider, ResetButton, SpanFields, useEffects } from "../../components/audio/fields";
import { useSoundOutput } from "../../components/audio/output";
import { SoundStage } from "../../components/audio/SoundStage";
import { soundOut, useForgetSounds } from "../../components/audio/SoundTool";
import { useSpans } from "../../components/audio/useSpans";
import { joinedName, type SoundEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { placesOf } from "../../engines/audio/dsp";
import { sizeOf } from "../../engines/audio/spans";
import { TOOL } from "../../text/tools";
import { saveSound, type SoundPlan } from "../../workers/sound";
import type { ToolProps } from "../registry";

const t = TOOL.joinAudio;
/** What is between a file and the next one. */
interface Joint {
  kind: keyof typeof t.joins;
  seconds: number;
}

export default function JoinAudio({ tool }: ToolProps) {
  const { value: { crossfade, gap, even }, set, reset } = useEffects({ crossfade: 0, gap: 0, even: false });
  const spans = useSpans();
  const joints = useFileState<Joint>(() => ({ kind: "same", seconds: 2 }));
  const format = useSoundOutput(tool.id);
  useForgetSounds();
  const joinAfter = (entry: SoundEntry): number => { const { kind, seconds } = joints.of(entry); return kind === "same" ? crossfade || -gap : kind === "gap" ? -seconds : seconds; };
  const planOf = (entries: readonly SoundEntry[]): SoundPlan => ({
    from: "row", works: entries.map(({ work }) => work), even, joins: entries.slice(0, -1).map(joinAfter), spans: entries.map(spans.partOf),
  });
  return (
    <Workspace<SoundEntry>
      tool={tool}
      runLabel={t.run}
      reorder
      minFiles={2}
      settings={[crossfade, gap, even, spans.all, joints.all, format.key]}
      stage={({ ready, activate }) => {
        const { starts } = placesOf(ready.map((entry) => sizeOf(spans.of(entry))), ready.slice(0, -1).map(joinAfter));
        return <SoundStage name={t.name} plan={planOf(ready)} flags={ready.map(({ work }, i) => ({ at: starts[i]!, name: work.name, onPress: () => activate(work.id) }))} />;
      }}
      options={({ ready, active }) => {
        const joint = joints.of(active);
        return (
          <>
            <Text size="sm" tone="muted">{t.order}</Text>
            <NumberSlider label={t.crossfade} min={0} max={15} step={0.1} unit="s" value={crossfade} onChange={(next) => set({ crossfade: next, ...(next ? { gap: 0 } : {}) })} />
            <NumberSlider label={t.gap} min={0} max={10} step={0.1} unit="s" value={gap} onChange={(next) => set({ gap: next, ...(next ? { crossfade: 0 } : {}) })} />
            <Switch label={t.even} checked={even} onCheckedChange={(next) => set({ even: next })} />
            <OptionGroup title={t.part(active.work.name)}>
              <SpanFields key={active.work.id} span={spans.of(active)} length={active.sound.seconds} onChange={(next) => spans.set(active, next)} />
              {ready.at(-1) !== active && (
                <>
                  <ChoiceList label={t.next} value={joint.kind} options={choicesOf(t.joins)} onChange={(kind) => joints.set(active, { ...joint, kind })} />
                  {joint.kind !== "same" && <NumberSlider label={t.seconds} min={0} max={15} step={0.1} unit="s" value={joint.seconds} onChange={(seconds) => joints.set(active, { ...joint, seconds })} />}
                </>
              )}
            </OptionGroup>
            {format.field({ files: ready, asOne: true })}
            <ResetButton changed={reset.changed || spans.touched || joints.touched} run={() => { reset.run(); spans.clear(); joints.clear(); }} />
          </>
        );
      }}
      all={async (entries, run) => {
        const plan = planOf(entries);
        const output = format.bestOfAll(entries);
        return [soundOut(`${joinedName(entries, t.name)}.${output.format}`, await saveSound(plan, output, null, run), output, plan)];
      }}
    />
  );
}
