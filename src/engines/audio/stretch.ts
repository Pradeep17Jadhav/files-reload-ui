import { createEngine } from "signalsmith-stretch";
import { lengthOf, type Pcm } from "./types";

/** Up to here tones move by the same number of notes. Above it they are mostly noise, which sounds better when it moves less. */
const TONES = 8000;

/** Changes speed and pitch apart from each other, with Signalsmith Stretch. */
export async function stretch(pcm: Pcm, speed: number, semitones: number, voice: boolean, onProgress: (value: number) => void = () => {}): Promise<Pcm> {
  const engine = await createEngine();
  engine._main();
  const count = pcm.channels.length;
  engine._presetDefault(count, pcm.rate);
  engine._setTransposeSemitones(semitones, TONES / pcm.rate);
  if (voice) engine._setFormantSemitones(0, true);
  const block = 2048;
  const most = Math.ceil(block * speed) + 2;
  const room = Math.max(block, most);
  const start = engine._setBuffers(count, room);
  const length = Math.max(1, Math.round(lengthOf(pcm) / speed));
  // What comes out first was made before the sound began.
  const late = engine._outputLatency() + Math.round(engine._inputLatency() / speed);
  const channels = pcm.channels.map(() => new Float32Array(length));
  let read = 0;
  for (let done = 0; done < length + late; done += block) {
    const next = Math.round((done + block) * speed);
    const size = next - read;
    // Looked up each time, since the memory can move when it grows.
    pcm.channels.forEach((channel, c) => {
      const into = new Float32Array(engine.HEAP8.buffer, start + c * room * 4, size);
      const part = channel.subarray(Math.min(read, channel.length), Math.min(next, channel.length));
      into.set(part);
      into.fill(0, part.length);
    });
    engine._process(size, block);
    channels.forEach((channel, c) => {
      const made = new Float32Array(engine.HEAP8.buffer, start + (c + count) * room * 4, block);
      const from = Math.max(0, late - done);
      const to = Math.min(block, length + late - done);
      if (to > from) channel.set(made.subarray(from, to), done + from - late);
    });
    read = next;
    if ((done / block) % 32 === 0) onProgress(done / (length + late));
  }
  return { rate: pcm.rate, channels };
}
