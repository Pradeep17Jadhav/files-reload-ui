import { useEffect, useRef, useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import MicOutlined from "uireload/icons/MicOutlined";
import PauseFilled from "uireload/icons/PauseFilled";
import PlayFilled from "uireload/icons/PlayFilled";
import StopFilled from "uireload/icons/StopFilled";
import { ChoiceList } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { formatTime } from "../../lib/format";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";

const t = TOOL.recorder;
/** The first ones lose nothing, or next to nothing. */
const TYPES = ["audio/webm;codecs=pcm", "audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];

/** Any louder, and the tops of the wave are cut off. */
const MOST = 0.985;
/** How often the live wave gets another bar, in milliseconds. */
const BAR = 50;

interface Session {
  recorder: MediaRecorder;
  stream: MediaStream;
  speakers: AudioContext;
  meter: AnalyserNode;
  /** Seconds before the last pause, and when it went on. */
  before: number;
  since: number;
}

interface Props {
  /** Nothing is there yet, so it has the whole page. */
  first: boolean;
  disabled: boolean;
  onRecorded(file: File): void;
}

/** Records from the microphone. What it hears only goes into the memory of this page. */
export function Recorder({ first, disabled, onRecorded }: Props) {
  const [state, setState] = useState<"idle" | "asking" | "counting" | "recording" | "paused">("idle");
  const [failed, setFailed] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [{ clean, countdown }, set] = useSettings("voice-recorder-microphone", { clean: true, countdown: false });
  const session = useRef<Session | null>(null);
  const gone = useRef(false);
  const wave = useRef<HTMLCanvasElement>(null);
  /** How loud it was so far, for the live wave. */
  const levels = useRef<number[]>([]);
  const [left, setLeft] = useState(0);
  const [loud, setLoud] = useState(false);
  const { microphones, microphone, setMicrophone, look } = useMicrophones();

  const release = () => {
    const now = session.current;
    session.current = null;
    if (!now) return;
    now.stream.getTracks().forEach((track) => track.stop());
    void now.speakers.close();
  };
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; release(); };
  }, []);

  const start = async () => {
    setFailed(false);
    setState("asking");
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { ...(microphone ? { deviceId: { ideal: microphone } } : {}), noiseSuppression: clean, echoCancellation: clean, autoGainControl: clean } });
      if (gone.current) return stream.getTracks().forEach((track) => track.stop());
      const type = TYPES.find((each) => MediaRecorder.isTypeSupported(each));
      const recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 256_000 });
      const speakers = new AudioContext();
      const meter = speakers.createAnalyser();
      meter.fftSize = 1024;
      speakers.createMediaStreamSource(stream).connect(meter);
      const parts: Blob[] = [];
      recorder.ondataavailable = ({ data }) => { if (data.size) parts.push(data); };
      recorder.onstop = () => {
        release();
        if (gone.current) return;
        setState("idle");
        const now = new Date();
        const two = (value: number) => String(value).padStart(2, "0");
        const name = `${t.name} ${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}.${two(now.getMinutes())}.${two(now.getSeconds())}.webm`;
        if (parts.length) onRecorded(new File(parts, name, { type: recorder.mimeType }));
      };
      // The microphone was unplugged.
      stream.getAudioTracks()[0]!.onended = () => { if (recorder.state !== "inactive") recorder.stop(); };
      session.current = { recorder, stream, speakers, meter, before: 0, since: performance.now() };
      void look();
      levels.current = [];
      if (countdown) {
        setState("counting");
        for (let n = 3; n > 0; n--) {
          setLeft(n);
          await new Promise((done) => setTimeout(done, 1000));
          // It was cancelled, or the page is gone.
          if (session.current?.recorder !== recorder) return;
        }
      }
      session.current.since = performance.now();
      recorder.start(1000);
      setSeconds(0);
      setState("recording");
    } catch {
      release();
      // Something failed before there was a session. The microphone must not stay on.
      stream?.getTracks().forEach((track) => track.stop());
      if (!gone.current) { setFailed(true); setState("idle"); }
    }
  };
  const cancel = () => { release(); setState("idle"); };
  /** Until the last piece has come, the buttons are still there after the end. */
  const stop = () => { if (session.current && session.current.recorder.state !== "inactive") session.current.recorder.stop(); };
  const pause = () => {
    const now = session.current;
    if (now?.recorder.state !== "recording") return;
    now.recorder.pause();
    now.before += (performance.now() - now.since) / 1000;
    setSeconds(now.before);
    setState("paused");
  };
  const resume = () => {
    const now = session.current;
    if (now?.recorder.state !== "paused") return;
    now.recorder.resume();
    now.since = performance.now();
    setState("recording");
  };

  useEffect(() => {
    if (state !== "recording") return;
    const samples = new Float32Array(1024);
    let [most, next, warned] = [0, performance.now() + BAR, -Infinity];
    let frame = requestAnimationFrame(function look(at) {
      const now = session.current;
      if (!now) return;
      now.meter.getFloatTimeDomainData(samples);
      const peak = samples.reduce((top, value) => Math.max(top, Math.abs(value)), 0);
      most = Math.max(most, peak);
      if (peak >= MOST) warned = at;
      setLoud(at - warned < 2000);
      while (performance.now() >= next) { levels.current.push(most); most = peak; next += BAR; }
      if (wave.current) drawLevels(wave.current, levels.current);
      setSeconds(now.before + (performance.now() - now.since) / 1000);
      frame = requestAnimationFrame(look);
    });
    return () => cancelAnimationFrame(frame);
  }, [state]);

  const size = first ? "lg" : "sm";
  const running = state === "recording" || state === "paused";
  const controls = state === "counting" ? (
    <>
      <span className="record-count" role="status">{left}</span>
      <Button size={size} onClick={cancel}>{T.run.cancel}</Button>
    </>
  ) : running ? (
    <>
      <Text as="span" className="record-time" {...(first ? { size: "xl" as const } : { size: "sm" as const })}>{formatTime(seconds)}</Text>
      <canvas ref={wave} className="record-wave" data-paused={state === "paused" || undefined} data-loud={loud || undefined} aria-hidden="true" />
      <span className="record-buttons">
        <Button size={size} startIcon={state === "paused" ? <PlayFilled /> : <PauseFilled />} onClick={state === "paused" ? resume : pause}>{state === "paused" ? t.resume : t.pause}</Button>
        <Button size={size} variant="solid" tone="primary" startIcon={<StopFilled />} onClick={stop}>{t.stop}</Button>
      </span>
    </>
  ) : (
    <Button size={size} {...(first ? { variant: "solid" as const, tone: "primary" as const } : {})} startIcon={<MicOutlined />} disabled={disabled} loading={state === "asking"} loadingText={t.asking} onClick={() => void start()}>
      {first ? t.start : t.another}
    </Button>
  );
  const problem = failed && <Alert size="sm" tone="danger">{T.errors["no-microphone"]}</Alert>;
  if (!first) return <div className="recorder-small">{controls}{loud && running && <Alert size="sm" tone="warning">{t.loud}</Alert>}{problem}</div>;
  return (
    <Tile className="recorder">
      <div className="recorder-body">
        {controls}
        {loud && running && <Alert size="sm" tone="warning">{t.loud}</Alert>}
        {!running && state !== "counting" && (
          <div className="record-choices">
            {microphones.length > 1 && <ChoiceList label={t.microphone} value={microphone} onChange={setMicrophone} options={[{ value: "", label: t.usual }, ...microphones]} />}
            <Switch label={t.clean} checked={clean} onCheckedChange={(next) => set({ clean: next })} />
            <Switch label={t.countdown} checked={countdown} onCheckedChange={(next) => set({ countdown: next })} />
          </div>
        )}
        {problem}
      </div>
    </Tile>
  );
}

/** The microphones that can be chosen. A browser only tells their names once one was allowed. */
function useMicrophones() {
  const [microphones, setMicrophones] = useState<{ value: string; label: string }[]>([]);
  const [microphone, setMicrophone] = useState("");
  const look = async () => {
    const devices = await navigator.mediaDevices?.enumerateDevices().catch(() => []) ?? [];
    const found = devices.filter(({ kind, deviceId }) => kind === "audioinput" && deviceId && deviceId !== "default" && deviceId !== "communications");
    setMicrophones(found.map(({ deviceId, label }, i) => ({ value: deviceId, label: label || t.unnamed(i + 1) })));
    setMicrophone((now) => (found.some(({ deviceId }) => deviceId === now) ? now : ""));
  };
  useEffect(() => {
    void look();
    const changed = () => void look();
    navigator.mediaDevices?.addEventListener("devicechange", changed);
    return () => navigator.mediaDevices?.removeEventListener("devicechange", changed);
  }, []);
  return { microphones, microphone, setMicrophone, look };
}

/** The last moments as bars, with the newest at the right. */
function drawLevels(canvas: HTMLCanvasElement, levels: readonly number[]): void {
  const ratio = window.devicePixelRatio || 1;
  const [width, height] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
  if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height];
  const pen = canvas.getContext("2d")!;
  pen.clearRect(0, 0, width, height);
  pen.fillStyle = getComputedStyle(canvas).color;
  const [bar, step] = [2 * ratio, 4 * ratio];
  for (let i = levels.length - 1, x = width - bar; i >= 0 && x >= 0; i--, x -= step) {
    // In decibels, as the ear hears it.
    const size = Math.max(0.02, 1 + (20 * Math.log10(levels[i]! + 1e-6)) / 60) * height;
    pen.fillRect(x, (height - size) / 2, bar, size);
  }
}
