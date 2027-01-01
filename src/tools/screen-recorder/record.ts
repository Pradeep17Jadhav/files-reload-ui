import { AppError } from "../../lib/errors";

/** The first one that the browser has. The H.264 of the first goes on when a shared window changes its size, which the usual one does not. */
const TYPES = ["video/mp4;codecs=avc3.640028,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
/** In bits for each second. Enough for text on a screen to stay sharp. */
const PICTURE = 4_000_000;
/** Short clips, so that they fit into the memory of any computer: this is about 900 MB at most. */
export const MOST_MINUTES = 30;
const MOST_BYTES = 950_000_000;
/** How often it looks, 50 ms apart, whether the sound has begun. */
const MOST_TRIES = 300;
/** A browser writes the head of the file first, and the rest once picture and sound are both there. */
const HEAD_BYTES = 1000;

export type Ending = "stopped" | "limit" | "broke";
export interface Recording {
  blob: Blob;
  ending: Ending;
  /** The sound of the computer was wanted, but not shared. */
  silent: boolean;
}
export interface Running {
  stop(): void;
  /** Ends everything without a recording. */
  cancel(): void;
  seconds(): number;
  done: Promise<Recording>;
}

export const canRecord = (): boolean => typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

/** Asks for the screen and the microphone, and records until it is stopped. `null` when nothing was shared. */
export async function startRecording({ microphone, sound }: { microphone: boolean; sound: boolean }): Promise<Running | null> {
  const streams: MediaStream[] = [];
  let mixer: AudioContext | null = null;
  const release = () => {
    for (const stream of streams) for (const track of stream.getTracks()) track.stop();
    if (mixer && mixer.state !== "closed") void mixer.close();
  };
  try {
    const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 } }, audio: sound }).catch((error: unknown) => {
      if ((error as Error).name === "NotAllowedError") return null;
      throw error;
    });
    if (!screen) return null;
    streams.push(screen);
    if (microphone) {
      streams.push(await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => { throw new AppError("no-microphone"); }));
    }
    const picture = screen.getVideoTracks()[0]!;
    const heard = streams.filter((stream) => stream.getAudioTracks().length > 0);
    const tracks: MediaStreamTrack[] = [picture];
    if (heard.length) {
      mixer = new AudioContext();
      const together = mixer.createMediaStreamDestination();
      for (const stream of heard) mixer.createMediaStreamSource(stream).connect(together);
      tracks.push(...together.stream.getAudioTracks());
      // The first sound on a page can take some seconds to begin. Until then it would be missing, or the voice ahead of the picture.
      void mixer.resume();
      for (let tries = 0; mixer.currentTime === 0; tries++) {
        if (tries === MOST_TRIES) throw new AppError("no-sound-start");
        await new Promise((next) => setTimeout(next, 50));
      }
    }
    // Sharing was ended again while it waited.
    if (picture.readyState === "ended") { release(); return null; }
    const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(new MediaStream(tracks), { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: PICTURE, audioBitsPerSecond: 128_000 });
    const parts: Blob[] = [];
    let [size, ending, cancelled] = [0, "stopped" as Ending, false];
    const since = performance.now();
    const seconds = () => (performance.now() - since) / 1000;
    const stop = () => { if (recorder.state !== "inactive") recorder.stop(); };
    let waiting = false;
    const end = (why: Ending) => {
      if (recorder.state === "inactive" || waiting) return;
      ending = why;
      if (cancelled || !heard.length || size > HEAD_BYTES) return stop();
      // Stopped right after the start, a slow computer would save it without its sound.
      waiting = true;
      setTimeout(stop, 5000);
    };
    const done = new Promise<Recording>((resolve, reject) => {
      recorder.ondataavailable = ({ data }) => {
        if (data.size) parts.push(data);
        size += data.size;
        if (waiting && size > HEAD_BYTES) return stop();
        // Here and not in a timer, which hardly runs while the page is behind another window.
        if (seconds() > MOST_MINUTES * 60 || size > MOST_BYTES) end("limit");
      };
      recorder.onerror = () => { ending = "broke"; };
      recorder.onstop = () => {
        release();
        if (cancelled) return;
        if (size) resolve({ blob: new Blob(parts, { type: recorder.mimeType }), ending, silent: sound && !screen.getAudioTracks().length });
        else reject(new AppError("internal"));
      };
    });
    // "Stop sharing" in the bar of the browser.
    picture.onended = () => end("stopped");
    recorder.start(1000);
    return { stop: () => end("stopped"), cancel: () => { cancelled = true; stop(); release(); }, seconds, done };
  } catch (error) {
    release();
    throw error;
  }
}
