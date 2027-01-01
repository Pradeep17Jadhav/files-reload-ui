import mp3Url from "wasm-media-encoders/wasm/mp3?url";
import oggUrl from "wasm-media-encoders/wasm/ogg.wasm?url";
import { AppError } from "../../lib/errors";
import { resample, withChannels } from "./dsp";
import { lengthOf, secondsOf, type Pcm, type SoundFormat, type SoundOutput } from "./types";

type Report = (value: number) => void;

/** What MP3 can have, by how many samples there are for each second. */
const HIGH = [32, 40, 48, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] as const;
const LOW = [8, 16, 24, 32, 40, 48, 64, 80, 96, 112, 128, 160] as const;
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000] as const;
type Mp3Rate = (typeof MP3_RATES)[number];
/** Firefox has no encoder for AAC, and other browsers have some of these. Chrome and Edge on Windows only have those from 96 to 192. */
const AAC = [24, 32, 48, 64, 96, 128, 160, 192, 256, 320];
/** The best that Vorbis has, and about how many kbit/s each step has for stereo. */
const VORBIS = [[-1, 45], [0, 64], [1, 80], [2, 96], [3, 112], [4, 128], [5, 160], [6, 192], [7, 224], [8, 256], [9, 320], [10, 500]] as const;

const atMost = <N extends number>(list: readonly N[], most: number): N => list.filter((value) => value <= most).at(-1) ?? list[0]!;

/** Gives an encoder a little at a time, and copies what it gives back, since it uses the same memory again. */
async function encodeWasm(pcm: Pcm, mime: "audio/mpeg" | "audio/ogg", settings: { bitrate?: number; vbrQuality?: number }, report: Report): Promise<Blob> {
  const { createEncoder } = await import("wasm-media-encoders");
  const encoder = await createEncoder(mime, mime === "audio/mpeg" ? mp3Url : oggUrl);
  encoder.configure({ sampleRate: pcm.rate, channels: pcm.channels.length as 1 | 2, ...settings } as Parameters<typeof encoder.configure>[0]);
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const length = lengthOf(pcm);
  const step = 1 << 16;
  for (let at = 0; at < length; at += step) {
    parts.push(encoder.encode(pcm.channels.map((channel) => channel.subarray(at, at + step))).slice());
    report(at / length);
  }
  parts.push(encoder.finalize().slice());
  return new Blob(parts, { type: mime });
}

const aacConfig = (rate: number, channels: number, kbits: number) => ({ codec: "mp4a.40.2", sampleRate: rate, numberOfChannels: channels, bitrate: kbits * 1000 });

/** The rates that the encoder of this browser has, in kbit/s, from the lowest to the highest. */
async function aacRates(rate: number, channels: number): Promise<number[]> {
  if (typeof AudioEncoder === "undefined") return [];
  const answers = await Promise.all(AAC.map((kbits) => AudioEncoder.isConfigSupported(aacConfig(rate, channels, kbits)).catch(() => null)));
  return AAC.filter((_, i) => answers[i]?.supported);
}
/** The same for the usual kind of sound. Empty when this browser cannot write M4A. */
export const m4aRates = (): Promise<number[]> => aacRates(44100, 2);

async function encodeM4a(sound: Pcm, most: number, report: Report): Promise<Blob> {
  const pcm = sound.rate === 44100 || sound.rate === 48000 ? sound : resample(sound, sound.rate % 11025 ? 48000 : 44100);
  const channels = pcm.channels.length;
  const rates = await aacRates(pcm.rate, channels);
  // None is as low as asked for: a little too good is better than no file.
  const kbits = rates.filter((value) => value <= most).at(-1) ?? rates[0];
  if (kbits === undefined) throw new AppError("cant-write");
  const { Muxer, ArrayBufferTarget } = await import("mp4-muxer");
  const muxer = new Muxer({ target: new ArrayBufferTarget(), audio: { codec: "aac", numberOfChannels: channels, sampleRate: pcm.rate }, fastStart: "in-memory", firstTimestampBehavior: "offset" });
  let problem: unknown = null;
  const encoder = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (error) => { problem = error; } });
  encoder.configure(aacConfig(pcm.rate, channels, kbits));
  const length = lengthOf(pcm);
  const step = 1 << 14;
  for (let at = 0; at < length && !problem; at += step) {
    const size = Math.min(step, length - at);
    const data = new Float32Array(size * channels);
    pcm.channels.forEach((channel, c) => data.set(channel.subarray(at, at + size), c * size));
    const part = new AudioData({ format: "f32-planar", sampleRate: pcm.rate, numberOfFrames: size, numberOfChannels: channels, timestamp: Math.round((at / pcm.rate) * 1e6), data });
    encoder.encode(part);
    part.close();
    while (encoder.encodeQueueSize > 20 && !problem) await new Promise((done) => setTimeout(done, 1));
    report(at / length);
  }
  await encoder.flush().catch((error: unknown) => { problem ??= error; });
  if (problem) throw new AppError("cant-write");
  encoder.close();
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: "audio/mp4" });
}

function encodeMp3(sound: Pcm, most: number, report: Report): Promise<Blob> {
  // Few bits sound better when they are spent on fewer tones and one channel.
  const mono = most < 64 ? withChannels(sound, 1) : sound;
  const wanted = most < 32 ? 16000 : most < 48 ? 24000 : mono.rate;
  const rate = atMost<Mp3Rate>(MP3_RATES, Math.min(wanted, mono.rate));
  const pcm = resample(mono, rate);
  return encodeWasm(pcm, "audio/mpeg", { bitrate: rate < 32000 ? atMost(rate < 16000 ? LOW.slice(0, 7) : LOW, most) : atMost(HIGH, most) }, report);
}

function encodeOgg(sound: Pcm, most: number, report: Report): Promise<Blob> {
  const pcm = sound.rate > 48000 ? resample(sound, 48000) : sound;
  const scale = pcm.channels.length === 1 ? 0.6 : 1;
  const [quality] = VORBIS.filter(([, kbits]) => kbits * scale <= most).at(-1) ?? VORBIS[0];
  return encodeWasm(pcm, "audio/ogg", { vbrQuality: quality }, report);
}

const BEST = 1000;

async function encodeOnce(pcm: Pcm, format: SoundFormat, most: number, bits: 16 | 24, report: Report): Promise<Blob> {
  switch (format) {
    case "wav": return (await import("./wav")).writeWav(pcm, bits);
    case "flac": return (await import("./flac")).writeFlac(pcm, bits, report);
    case "mp3": return encodeMp3(pcm, most, report);
    case "ogg": return encodeOgg(pcm, most, report);
    case "m4a": return encodeM4a(pcm, most, report);
  }
}

/** Writes a sound file: as good as its format allows, or as good as fits. */
export async function encodeSound(sound: Pcm, { format, bitrate = BEST, targetBytes, bits = 16, rate = sound.rate, channels }: SoundOutput, report: Report = () => {}): Promise<Blob> {
  const pcm = resample(withChannels(sound, channels ?? sound.channels.length), rate);
  if (!targetBytes) return encodeOnce(pcm, format, bitrate, bits, report);
  let most = Math.min(320, ((targetBytes * 0.98 - 2000) * 8) / secondsOf(pcm) / 1000);
  const least = format === "m4a" ? (await m4aRates())[0] ?? 0 : 8;
  for (let tries = 0; tries < 6 && most >= least; tries++) {
    // Nobody knows how many tries it takes, so each one gets half of what is left.
    const left = 0.5 ** tries;
    const blob = await encodeOnce(pcm, format, most, bits, (value) => report(1 - left + (left / 2) * value));
    if (blob.size <= targetBytes) return blob;
    most *= Math.min(0.9, (targetBytes / blob.size) * 0.97);
  }
  throw new AppError("cant-fit");
}
