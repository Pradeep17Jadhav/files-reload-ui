import { ChoiceRadios, choicesOf } from "../../components/fields";
import { useEffects } from "../../components/audio/fields";
import { SoundTool } from "../../components/audio/SoundTool";
import type { SoundEntry } from "../../components/workspace/entries";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.toMono;
type Kind = keyof typeof t.kinds;
const DEFAULTS: { kind: Kind; from: keyof typeof t.sides } = { kind: "mono", from: "both" };

export default function StereoToMono({ tool }: ToolProps) {
  const { value: { kind, from }, set, reset } = useEffects(DEFAULTS);
  const isDone = ({ sound }: SoundEntry) => sound.channels === (kind === "stereo" ? 2 : 1);
  return (
    <SoundTool tool={tool} runLabel={t.runs[kind]} suffix={{ mono: "mono", swap: "swapped", stereo: "stereo" }[kind]} settings={[kind, from]} reset={reset}
      channels={({ sound }) => (kind === "mono" ? 1 : kind === "stereo" ? 2 : sound.channels === 1 ? 1 : 2)}
      ops={(entry) => (isDone(entry) ? [] : [kind === "mono" ? { type: "mono", from } : { type: kind }])}
      blocked={({ ready }) => (ready.every(isDone) ? t.already[kind] : null)}
      compareSize
      options={() => (
        <>
          <ChoiceRadios label={t.what} value={kind} options={choicesOf(t.kinds)} onChange={(next) => set({ kind: next })} />
          {kind === "mono" && <ChoiceRadios label={t.from} value={from} options={choicesOf(t.sides)} onChange={(next) => set({ from: next })} />}
        </>
      )} />
  );
}
