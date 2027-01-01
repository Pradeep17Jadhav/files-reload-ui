import { useState } from "react";
import { Switch } from "uireload/components/switch";
import { SpanFields } from "../../components/audio/fields";
import { useSoundOutput } from "../../components/audio/output";
import { SoundTool } from "../../components/audio/SoundTool";
import { useSpans } from "../../components/audio/useSpans";
import { ChoiceButtons } from "../../components/fields";
import type { AudioOp } from "../../engines/audio/types";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";
import { Recorder } from "./Recorder";

const t = TOOL.recorder;
/** In kbit/s, which is plenty for one voice. */
const SPEECH = 96;

/** Records, and then offers what most recordings need: a cut at both ends, and one loudness. */
export default function VoiceRecorder({ tool }: ToolProps) {
  const spans = useSpans();
  const [level, setLevel] = useState(false);
  const [mono, setMono] = useState(true);
  const format = useSoundOutput(tool.id, { mustChoose: true, ...(mono ? { usual: SPEECH } : {}) });
  const even: AudioOp[] = level ? [{ type: "level", lufs: -16 }] : [];
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix="" settings={[spans.all, level, mono]} format={format} free
      source={(add, first, disabled) => <Recorder first={first} disabled={disabled} onRecorded={(file) => add([file])} />}
      channels={({ sound }) => (mono || sound.channels === 1 ? 1 : 2)}
      adjust={(output) => (mono ? { ...output, channels: 1 } : output)}
      ops={(entry) => { const part = spans.partOf(entry); return part ? [{ type: "trim", ...part }, ...even] : even; }}
      heard={() => even}
      reset={{ changed: level || !mono || spans.touched, run: () => { setLevel(false); setMono(true); spans.clear(); } }}
      player={({ active }) => ({ select: spans.selectIn(active) })}
      options={({ active }) => (
        <>
          <SpanFields key={active.work.id} span={spans.of(active)} length={active.sound.seconds} onChange={(next) => spans.set(active, next)} />
          <ChoiceButtons label={t.loudness} value={level ? "even" : "same"} onChange={(next) => setLevel(next === "even")} options={[{ value: "same", label: t.same }, { value: "even", label: t.even }]} />
          <Switch label={t.mono} checked={mono} onCheckedChange={setMono} />
        </>
      )} />
  );
}
