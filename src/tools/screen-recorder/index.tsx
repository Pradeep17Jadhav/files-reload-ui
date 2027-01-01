import { useEffect, useRef, useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { Stack } from "uireload/components/stack";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import CutOutlined from "uireload/icons/CutOutlined";
import Download from "uireload/icons/Download";
import ScreenShareOutlined from "uireload/icons/ScreenShareOutlined";
import StopFilled from "uireload/icons/StopFilled";
import { navigate } from "../../app/RouterLink";
import { handOver, setUnsaved } from "../../app/session";
import { useSettings } from "../../components/hooks";
import { StageNote } from "../../components/Stage";
import { ToolHead } from "../../components/ToolHead";
import VideoView from "../../components/video/VideoView";
import { download } from "../../lib/download";
import { errorCode, type ErrorCode } from "../../lib/errors";
import { formatBytes, formatTime } from "../../lib/format";
import { makeWorkFile } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { cutVideo } from "../../workers/video";
import type { ToolProps } from "../registry";
import { canRecord, MOST_MINUTES, startRecording, type Recording, type Running } from "./record";

const t = TOOL.screen;
interface Clip extends Recording { name: string; kind: "mp4" | "webm" }

export default function ScreenRecorder({ tool }: ToolProps) {
  const [{ microphone, sound }, set] = useSettings(tool.id, { microphone: true, sound: true });
  const [state, setState] = useState<"idle" | "asking" | "recording" | "finishing">("idle");
  /** Known once the page runs, since the one that is saved with the site is written without a browser. */
  const [able, setAble] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState<Clip | null>(null);
  const [problem, setProblem] = useState<ErrorCode | "refused" | null>(null);
  const running = useRef<Running | null>(null);
  const gone = useRef(false);

  useEffect(() => {
    setAble(canRecord());
    gone.current = false;
    return () => { gone.current = true; running.current?.cancel(); setUnsaved(false); };
  }, []);
  useEffect(() => {
    if (state !== "recording") return;
    const timer = setInterval(() => setSeconds(running.current?.seconds() ?? 0), 250);
    return () => clearInterval(timer);
  }, [state]);

  const start = async () => {
    setProblem(null);
    setState("asking");
    try {
      const now = await startRecording({ microphone, sound });
      if (gone.current) return now?.cancel();
      if (!now) { setProblem("refused"); return setState("idle"); }
      running.current = now;
      setClip(null);
      setSeconds(0);
      setState("recording");
      setUnsaved(true);
      const made = await now.done;
      running.current = null;
      if (gone.current) return;
      setState("finishing");
      setClip(await finish(made));
    } catch (error) {
      if (gone.current) return;
      setProblem(errorCode(error));
      setUnsaved(false);
    }
    setState("idle");
  };
  const save = ({ blob, name }: Clip) => { download(blob, name); setUnsaved(false); };
  const trim = ({ blob, name, kind }: Clip) => {
    handOver([makeWorkFile(name, blob, kind)]);
    setUnsaved(false);
    navigate("/trim-video/");
  };

  const busy = state !== "idle";
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace solo">
        <div className="stage">
          {clip && !busy ? (
            <>
              {clip.ending === "limit" && <Alert size="sm" tone="info">{t.ended}</Alert>}
              {clip.ending === "broke" && <Alert size="sm" tone="warning">{t.broke}</Alert>}
              {clip.silent && <Alert size="sm" tone="info">{t.silent}</Alert>}
              <VideoView blob={clip.blob} />
            </>
          ) : (
            <div className="screen-stage">
              {state === "recording" ? <><Text as="span" size="xl" className="record-time">{formatTime(seconds)}</Text><Text role="status">{t.recording}</Text></>
                : state === "finishing" ? <StageNote busy title={t.finishing} />
                : !able ? <StageNote icon={<ScreenShareOutlined />} title={t.cant} description={t.cantHelp} />
                : <StageNote icon={<ScreenShareOutlined />} title={t.intro} description={t.how(MOST_MINUTES, microphone)} />}
            </div>
          )}
        </div>
        <Tile as="aside" className="panel" maxHeight="100%" aria-label={tool.name} footer={
          <Stack spacing={1} className="run">
            {problem && <Alert size="sm" tone={problem === "refused" ? "info" : "danger"}>{problem === "refused" ? t.refused : T.errors[problem]}</Alert>}
            {state === "recording" ? <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<StopFilled />} onClick={() => running.current?.stop()}>{t.stop}</Button>
              : clip && !busy ? (
                <>
                  <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<Download />} onClick={() => save(clip)}>{t.download}</Button>
                  <Button fullWidth startIcon={<CutOutlined />} onClick={() => trim(clip)}>{t.trim}</Button>
                  <Button fullWidth startIcon={<ScreenShareOutlined />} onClick={() => void start()}>{t.again}</Button>
                </>
              ) : <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<ScreenShareOutlined />} disabled={!able} loading={busy} loadingText={state === "asking" ? t.waiting : t.finishing} onClick={() => void start()}>{t.start}</Button>}
          </Stack>
        }>
          <div className="options">
            {clip && !busy && <Text weight="semibold">{clip.name} <Text as="span" size="sm" tone="muted">{formatBytes(clip.blob.size)}</Text></Text>}
            <Switch label={t.microphone} checked={microphone} disabled={busy || !able} onCheckedChange={(next) => set({ microphone: next })} />
            <Switch label={t.sound} {...(sound ? { helperText: t.soundHelp } : {})} checked={sound} disabled={busy || !able} onCheckedChange={(next) => set({ sound: next })} />
          </div>
        </Tile>
      </div>
    </div>
  );
}

/** Recorders do not write how long a video is, so that players cannot move in it. This puts it right, without writing the pictures again. */
async function finish(made: Recording): Promise<Clip> {
  const kind = made.blob.type.startsWith("video/mp4") ? "mp4" : "webm";
  const blob = await cutVideo(made.blob, kind, { span: null, picture: true, sound: true }).catch(() => made.blob);
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, "0");
  const name = `${t.name} ${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}.${two(now.getMinutes())}.${two(now.getSeconds())}.${kind}`;
  return { ...made, blob, name, kind };
}
