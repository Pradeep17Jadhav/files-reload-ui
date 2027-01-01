import { useState } from "react";
import { ChoiceButtons } from "../../components/fields";
import { useFileState } from "../../components/hooks";
import { SpanFields } from "../../components/audio/fields";
import { SoundTool } from "../../components/audio/SoundTool";
import type { Span } from "../../engines/audio/types";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.reverseAudio;

export default function ReverseAudio({ tool }: ToolProps) {
  const [what, setWhat] = useState<"all" | "part">("all");
  const spans = useFileState<Span | null>(() => null);
  const some = what === "part";
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix="reversed" settings={[what, spans.all]} reset={{ changed: some || spans.touched, run: () => { setWhat("all"); spans.clear(); } }}
      ops={(entry) => { const span = spans.of(entry); return !some ? [{ type: "reverse" }] : span ? [{ type: "reverse", span }] : []; }}
      blocked={({ ready }) => (some && ready.every((entry) => !spans.of(entry)) ? T.sound.dragHelp : null)}
      player={({ active }) => { const span = spans.of(active); return some ? { select: { look: "mark", spans: span ? [span] : [], active: 0, onChange: ([next]) => spans.set(active, next!) } } : {}; }}
      options={({ active }) => {
        const span = spans.of(active);
        return (
          <>
            <ChoiceButtons label={t.what} value={what} onChange={setWhat} options={[{ value: "all", label: t.all }, { value: "part", label: t.part }]} />
            {some && span && <SpanFields key={active.work.id} span={span} length={active.sound.seconds} onChange={(next) => spans.set(active, next)} />}
          </>
        );
      }} />
  );
}
