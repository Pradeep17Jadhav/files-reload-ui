import { lazy, Suspense } from "react";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { useSettings } from "../../components/hooks";
import { SpanFields } from "../../components/audio/fields";
import { useSoundOutput } from "../../components/audio/output";
import { SoundTool } from "../../components/audio/SoundTool";
import { useSpans } from "../../components/audio/useSpans";
import { outName } from "../../lib/names";
import { TOOL } from "../../text/tools";
import { copyOut } from "../../workers/sound";
import type { ToolProps } from "../registry";

const t = TOOL.extractAudio;
/** Only for a video that is too long for the sound player. */
const VideoView = lazy(() => import("../../components/video/VideoView"));

export default function ExtractAudio({ tool }: ToolProps) {
  const [{ keep }, set] = useSettings(tool.id, { keep: false });
  const spans = useSpans();
  const format = useSoundOutput(tool.id, { mustChoose: true });
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix="" settings={[keep, spans.all]} format={format} free fixedFormat
      ops={(entry) => { const span = spans.partOf(entry); return span ? [{ type: "trim", ...span }] : []; }}
      heard={() => []}
      reset={{ changed: spans.touched, run: spans.clear }}
      instead={(entry, run) => ((keep || entry.sound.closed) && entry.sound.copies ? copyOut(entry.work, spans.partOf(entry), entry.sound.tags, run).then((blob) => [{ name: outName(entry.work.name, "", "m4a"), blob, kind: "m4a" as const }]) : null)}
      insteadOfPlayer={({ work, sound }) => (sound.closed ? <Suspense key={work.id}><VideoView blob={work.file} /></Suspense> : null)}
      player={({ active }) => ({ select: spans.selectIn(active) })}
      options={({ active, ready }) => {
        const open = ready.filter(({ sound }) => !sound.closed);
        const can = open.some(({ sound }) => sound.copies);
        const all = open.every(({ sound }) => sound.copies);
        return (
          <>
            <SpanFields key={active.work.id} span={spans.of(active)} length={active.sound.seconds} onChange={(next) => spans.set(active, next)} />
            {can && <Switch label={t.keep} helperText={t.keepHelp} checked={keep} onCheckedChange={(next) => set({ keep: next })} />}
            {active.sound.closed && <Text size="sm" tone="muted">{t.long}</Text>}
            {open.length > 0 && !(keep && all) && format.field({ files: open })}
          </>
        );
      }} />
  );
}
