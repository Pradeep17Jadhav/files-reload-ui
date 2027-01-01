import { useState, type Ref } from "react";
import { Alert } from "uireload/components/alert";
import { TOOL } from "../../text/tools";
import { useBlobUrl } from "../hooks";

/** Plays a video. The browser reads it from its place on the device, a little at a time. */
export default function VideoView({ blob, videoRef, onTime }: { blob: Blob; videoRef?: Ref<HTMLVideoElement>; onTime?(seconds: number): void }) {
  const url = useBlobUrl(blob);
  const [failed, setFailed] = useState(false);
  return (
    <>
      {failed && <Alert size="sm" tone="info">{TOOL.video.cantShow}</Alert>}
      <div className="video-view" hidden={failed}>
        {/* A file that somebody chose has no subtitles that this page could know of. */}
        {url && <video key={url} ref={videoRef} src={url} controls playsInline preload="metadata" onError={() => setFailed(true)} onLoadedMetadata={({ currentTarget }) => setFailed(!currentTarget.videoWidth)}
          {...(onTime ? { onTimeUpdate: ({ currentTarget }) => onTime(currentTarget.currentTime) } : {})} />}
      </div>
    </>
  );
}
