import { NumberField } from "uireload/components/number-field";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { useFileState } from "../../components/hooks";
import { Pair } from "../../components/layout";
import { Shortcuts } from "../../components/Shortcuts";
import { FindFacts, useFacts } from "../../components/audio/facts";
import { NumberSlider, useEffects } from "../../components/audio/fields";
import { SoundTool } from "../../components/audio/SoundTool";
import { TimeField } from "../../components/audio/TimeField";
import type { SoundEntry } from "../../components/workspace/entries";
import { formatTime } from "../../lib/format";
import { clamp } from "../../lib/numbers";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.changeSpeed;
const COMMON = [0.5, 0.75, 1, 1.25, 1.5, 2];
const [LEAST, MOST] = [0.25, 4];
/** Four digits, since a wanted length or tempo is seldom a round speed. */
const fit = (speed: number) => Math.round(clamp(speed, LEAST, MOST) * 10000) / 10000;

export default function ChangeSpeed({ tool }: ToolProps) {
  const { value: { speed, pitch }, set, reset } = useEffects({ speed: 1, pitch: true });
  const facts = useFacts();
  /** A tempo that a person knows better. */
  const typed = useFileState<number | null>(() => null);
  const bpmOf = (entry: SoundEntry) => typed.of(entry) ?? facts.of(entry)?.bpm ?? null;
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix={`${Number(speed.toFixed(2))}x`} settings={[speed, pitch]} reset={{ changed: reset.changed || typed.touched, run: () => { reset.run(); typed.clear(); } }}
      background={({ active }) => <FindFacts entries={[active]} facts={facts} />}
      ops={() => (speed === 1 ? [] : pitch ? [{ type: "stretch", speed, semitones: 0, voice: false }] : [{ type: "tape", speed }])}
      options={({ active }) => {
        const { seconds } = active.sound;
        const bpm = bpmOf(active);
        return (
          <>
            <Text weight="semibold" className="wave-time" role="status">{t.lengths(formatTime(seconds, 1), formatTime(seconds / speed, 1))}</Text>
            <NumberSlider label={t.speed} min={LEAST} max={MOST} step={0.01} unit="×" value={speed} onChange={(next) => set({ speed: next })} />
            <Shortcuts label={t.common} selected={[speed]} options={COMMON.map((value) => ({ value, label: `${value}×` }))} onPress={(next) => set({ speed: next })} />
            <TimeField key={active.work.id} label={t.length} value={seconds / speed} onChange={(next) => next > 0 && set({ speed: fit(seconds / next) })} />
            <div role="group" aria-label={t.tempo}>
              <Pair>
                <NumberField fullWidth size="sm" label={t.now} min={20} max={400} precision={1} value={bpm} onValueChange={(next) => next && typed.set(active, next)} />
                <NumberField fullWidth size="sm" label={t.wanted} min={5} max={999} precision={1} disabled={!bpm} value={bpm && Math.round(bpm * speed * 10) / 10} onValueChange={(next) => next && bpm && Math.abs(next - bpm * speed) > 0.051 && set({ speed: fit(next / bpm) })} />
              </Pair>
              {!facts.of(active) && <Text size="sm" tone="muted">{t.looking}</Text>}
            </div>
            <Switch label={t.pitch} checked={pitch} onCheckedChange={(next) => set({ pitch: next })} />
          </>
        );
      }} />
  );
}
