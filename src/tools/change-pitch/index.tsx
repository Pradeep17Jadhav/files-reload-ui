import { NumberField } from "uireload/components/number-field";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { FindFacts, useFacts } from "../../components/audio/facts";
import { NumberSlider, useEffects } from "../../components/audio/fields";
import { SoundTool } from "../../components/audio/SoundTool";
import { movedKey } from "../../engines/audio/analyze";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.changePitch;

export default function ChangePitch({ tool }: ToolProps) {
  const { value: { semitones, cents, voice }, set, reset } = useEffects({ semitones: 0, cents: 0, voice: false });
  const facts = useFacts();
  const all = semitones + cents / 100;
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix="pitch" settings={[all, voice]} reset={reset}
      background={({ active }) => <FindFacts entries={[active]} facts={facts} />}
      ops={() => (all ? [{ type: "stretch", speed: 1, semitones: all, voice }] : [])}
      options={({ active }) => {
        const known = facts.of(active);
        return (
          <>
            <NumberField fullWidth label={t.semitones} controls="split" align="center" min={-24} max={24} format={{ signDisplay: "exceptZero" }} value={semitones} onValueChange={(next) => next !== null && set({ semitones: Math.round(next) })} />
            <Text weight="semibold" role="status">{!known ? t.looking : known.key ? t.key(known.key, movedKey(known.key, Math.round(all))) : t.noKey}</Text>
            <NumberSlider label={t.cents} min={-50} max={50} unit="cents" value={cents} onChange={(next) => set({ cents: next })} />
            <Switch label={t.voice} checked={voice} onCheckedChange={(next) => set({ voice: next })} />
          </>
        );
      }} />
  );
}
