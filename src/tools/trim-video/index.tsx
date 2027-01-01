import { useRef } from "react";
import { Button } from "uireload/components/button";
import { Slider } from "uireload/components/slider";
import { Text } from "uireload/components/text";
import PlayFilled from "uireload/icons/PlayFilled";
import { SpanFields } from "../../components/audio/fields";
import { useFileState } from "../../components/hooks";
import type { VideoEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import VideoView from "../../components/video/VideoView";
import { isWhole, withTypedEdge } from "../../engines/audio/spans";
import type { Span } from "../../engines/audio/types";
import { keyBefore } from "../../engines/video/types";
import { formatTime } from "../../lib/format";
import { outName, videoEnding } from "../../lib/names";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { cutVideo } from "../../workers/video";
import type { ToolProps } from "../registry";

const t = TOOL.video;

export default function TrimVideo({ tool }: ToolProps) {
  const spans = useFileState<Span>(({ video }) => ({ start: 0, end: video!.seconds }));
  const player = useRef<HTMLVideoElement>(null);
  /** Where "Play this part" ends. */
  const until = useRef(Infinity);
  const beginOf = ({ video }: VideoEntry, { start }: Span) => keyBefore(video.keys, start);
  const show = (time: number) => { until.current = Infinity; if (player.current) player.current.currentTime = time; };
  return (
    <Workspace<VideoEntry>
      tool={tool}
      runLabel={t.trim}
      settings={spans.all}
      blocked={({ active }) => (isWhole(spans.of(active), active.video.seconds) ? T.sound.nothingYet : null)}
      each={async (entry, context) => {
        const { work } = entry;
        const blob = await cutVideo(work.file, work.kind, { span: spans.of(entry), picture: true, sound: true }, context);
        return [{ name: outName(work.name, "trimmed", videoEnding(work.name, work.kind)), blob, kind: work.kind }];
      }}
      stage={({ active }) => {
        const span = spans.of(active);
        const edge = (which: "start" | "end") => { const now = player.current?.currentTime; if (now !== undefined) spans.set(active, withTypedEdge(span, which, now, active.video.seconds)); };
        return (
          <div className="video-stage" key={active.work.id}>
            <VideoView blob={active.work.file} videoRef={player} onTime={(now) => { if (now >= until.current) { until.current = Infinity; player.current?.pause(); } }} />
            <Slider label={t.part} hideLabel min={0} max={active.video.seconds} step={0.1} value={[span.start, span.end]} hideValueText getAriaValueText={(value) => formatTime(value, 1)}
              onValueChange={([start, end]) => {
                const next = withTypedEdge(span, start === span.start ? "end" : "start", start === span.start ? end! : start!, active.video.seconds);
                spans.set(active, next);
                show(start === span.start ? next.end : next.start);
              }} />
            <div className="video-buttons">
              <Button size="sm" onClick={() => edge("start")}>{T.sound.startHere}</Button>
              <Button size="sm" startIcon={<PlayFilled />} onClick={() => { show(beginOf(active, span)); until.current = span.end; void player.current?.play().catch(() => {}); }}>{t.playPart}</Button>
              <Button size="sm" onClick={() => edge("end")}>{T.sound.endHere}</Button>
            </div>
          </div>
        );
      }}
      options={({ active }) => {
        const span = spans.of(active);
        const begins = beginOf(active, span);
        return (
          <>
            <SpanFields key={active.work.id} span={span} length={active.video.seconds} onChange={(next) => spans.set(active, next)} />
            <Text size="sm" tone="muted" role="status">{span.start - begins < 0.05 ? t.exact : t.begins(formatTime(begins, 1))}</Text>
            <Text size="sm" tone="muted">{T.sound.selected(formatTime(span.end - begins, 1))}</Text>
          </>
        );
      }}
    />
  );
}
