import { Text } from "uireload/components/text";
import VideoView from "../../components/video/VideoView";
import type { VideoEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { outName, videoEnding } from "../../lib/names";
import { TOOL } from "../../text/tools";
import { cutVideo } from "../../workers/video";
import type { ToolProps } from "../registry";

const t = TOOL.video;

export default function MuteVideo({ tool }: ToolProps) {
  return (
    <Workspace<VideoEntry>
      tool={tool}
      runLabel={t.mute}
      settings={null}
      blocked={({ ready }) => (ready.every(({ video }) => !video.sounds) ? t.noSound : null)}
      each={async ({ work }, context) => {
        const blob = await cutVideo(work.file, work.kind, { span: null, picture: true, sound: false }, context);
        return [{ name: outName(work.name, "muted", videoEnding(work.name, work.kind)), blob, kind: work.kind }];
      }}
      stage={({ active }) => <VideoView key={active.work.id} blob={active.work.file} />}
      options={({ active }) => <Text size="sm" tone="muted">{active.video.sounds ? t.same : t.noSound}</Text>}
    />
  );
}
