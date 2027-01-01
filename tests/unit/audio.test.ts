import { expect, test } from "vitest";
import { beatOf, keyOfMusic, movedKey, shortKey } from "../../src/engines/audio/analyze";
import { applyOps, join, loudnessOf, mix, pausesIn, peakOf, placesOf, quietLevel, quietNear, resample, responseOf, silencesIn, toStereo } from "../../src/engines/audio/dsp";
import { concat, fromText, putBe32, putLe32 } from "../../src/engines/audio/bytes";
import { writeFlac } from "../../src/engines/audio/flac";
import { canCopy, type SoundTrack } from "../../src/engines/audio/mp4";
import { probe } from "../../src/engines/audio/probe";
import { readTags, roomFor, writeTags } from "../../src/engines/audio/tags";
import { lengthOf, NO_TAGS, secondsOf, type AudioOp, type Layer, type Pcm } from "../../src/engines/audio/types";
import { writeWav } from "../../src/engines/audio/wav";
import { around, lengthOfAll, merged, withEdge, withTypedEdge } from "../../src/engines/audio/spans";
import { tagsOfName } from "../../src/tools/song-details/fromName";
import { sniff } from "../../src/lib/fileType";
import { formatTime, parseTime } from "../../src/lib/format";

const RATE = 8000;
const sound = (seconds: number, wave: (t: number) => number, rate = RATE): Pcm => ({ rate, channels: [Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => wave(i / rate))] });
const tone = (hertz: number, loud = 0.5) => (t: number) => loud * Math.sin(2 * Math.PI * hertz * t);
const layer = (pcm: Pcm, more: Partial<Layer> = {}): Layer => ({ pcm, db: 0, at: 0, loop: false, in: 0, out: 0, duck: 0, ...more });
/** The loudest moment from one time to another. */
const loudest = ({ rate, channels }: Pcm, from: number, to: number) => channels[0]!.slice(from * rate, to * rate).reduce((most, value) => Math.max(most, Math.abs(value)), 0);
const edit = (pcm: Pcm, ...ops: AudioOp[]) => applyOps(pcm, ops, () => { throw new Error("not here"); });

test("times are written and read", () => {
  expect([formatTime(187), formatTime(3727), formatTime(59.96, 1), formatTime(2, 2)]).toEqual(["3:07", "1:02:07", "1:00.0", "0:02.00"]);
  expect([parseTime("1:23.5"), parseTime("83,5"), parseTime("1:00:01"), parseTime("abc"), parseTime("")]).toEqual([83.5, 83.5, 3601, null, null]);
});

test("trimming and cutting out keep the right length", async () => {
  expect(secondsOf(await edit(sound(4, tone(300)), { type: "trim", start: 1, end: 2.5 }))).toBeCloseTo(1.5, 3);
  expect(secondsOf(await edit(sound(4, tone(300)), { type: "remove", spans: [{ start: 1, end: 2 }] }))).toBeCloseTo(3, 1);
});

test("silence is found, and removed except for a short pause", async () => {
  const talk = sound(6, (t) => (t >= 2 && t < 4 ? 0 : tone(300)(t)));
  const [silence, ...more] = silencesIn(talk, -40, 0.5);
  expect(more).toEqual([]);
  expect(silence!.start).toBeCloseTo(2, 1);
  expect(silence!.end).toBeCloseTo(4, 1);
  expect(secondsOf(await edit(talk, { type: "unsilence", threshold: -40, least: 0.5, keep: 0.2 }))).toBeCloseTo(4.2, 1);
});

test("loudness is measured and set as broadcasters do", async () => {
  const pcm = sound(3, tone(997, 0.1), 48000);
  // EBU Tech 3341: -23 dB in both channels is -23 LUFS. A mono file comes out of both speakers, so it is the same.
  const stereo = { rate: 48000, channels: [pcm.channels[0]!, pcm.channels[0]!] };
  expect(loudnessOf(stereo)).toBeCloseTo(-20, 0);
  expect(loudnessOf(pcm)).toBeCloseTo(loudnessOf(stereo)!, 5);
  expect(loudnessOf(await edit(stereo, { type: "level", lufs: -14 }))).toBeCloseTo(-14, 1);
  expect(loudnessOf(sound(1, () => 0))).toBeNull();
});

test("nothing gets louder than a file can hold", async () => {
  expect(peakOf(await edit(sound(1, tone(300)), { type: "gain", db: 20 }))).toBeLessThanOrEqual(0.99);
  expect(peakOf(mix([layer(sound(1, tone(300, 0.9))), layer(sound(1, tone(300, 0.9)))]))).toBeLessThanOrEqual(0.99);
});

test("joining overlaps in a crossfade, and mixing repeats until the others end", () => {
  const [a, b] = [sound(2, tone(300)), sound(3, tone(400))];
  expect(secondsOf(join([a, b], [1]))).toBeCloseTo(4, 3);
  expect(secondsOf(join([a, b], [-1]))).toBeCloseTo(6, 3);
  expect(secondsOf(mix([layer(b), layer(sound(0.5, tone(200)), { loop: true })]))).toBeCloseTo(3, 3);
});

test("another sample rate keeps the tone", () => {
  const { channels: [channel] } = resample(sound(1, tone(440), 44100), 48000);
  const wanted = sound(1, tone(440), 48000).channels[0]!;
  for (let i = 1000; i < 47000; i += 997) expect(channel![i]).toBeCloseTo(wanted[i]!, 2);
});

test("beat and key", () => {
  const rate = 11025;
  const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);
  const chord = [57, 60, 64, 69].map(hertz);
  const song = sound(12, (t) => chord.reduce((sum, f) => sum + 0.08 * Math.sin(2 * Math.PI * f * t), 0) + 0.5 * Math.exp(-(t % 0.6) * 40) * Math.sin(2 * Math.PI * 70 * (t % 0.6)), rate).channels[0]!;
  expect(beatOf(song)).toBeCloseTo(100, 0);
  expect(keyOfMusic(song)).toEqual({ key: "A minor", camelot: "8A" });
});

test("song details survive in WAV and FLAC, and the sound stays", async () => {
  const pcm = sound(1, tone(300));
  const tags = { ...NO_TAGS, title: "Lied Ünö", artist: "日本", track: "3/12", albumArtist: "Various", disc: "1/2", composer: "J. S. Bach", comment: "A note", lyrics: "First line\nSecond line", bpm: "128", key: "Am", cover: new Blob([Uint8Array.of(0x89, 80, 78, 71, 1, 2, 3)]) };
  for (const [kind, blob] of [["wav", writeWav(pcm, 16)], ["flac", writeFlac(pcm, 16)]] as const) {
    const made = await writeTags(blob, kind, tags);
    const { cover, ...text } = await readTags(made, kind);
    expect(text).toEqual((({ cover: _, ...words }) => words)(tags));
    expect(new Uint8Array(await cover!.arrayBuffer())).toEqual(new Uint8Array(await tags.cover.arrayBuffer()));
    expect(sniff(new Uint8Array(await made.arrayBuffer()))).toBe(kind);
    expect((await writeTags(made, kind, NO_TAGS)).size).toBeLessThanOrEqual(blob.size + 50);
  }
});

test("FLAC is smaller than WAV", () => {
  const pcm = sound(2, tone(300));
  expect(writeFlac(pcm, 16).size).toBeLessThan(writeWav(pcm, 16).size * 0.8);
  expect(lengthOf(pcm)).toBe(16000);
});

test("each join can be another one, and none is longer than half of its neighbors", () => {
  expect(placesOf([4, 2, 6], [3, -1])).toEqual({ starts: [0, 3, 6], joins: [1, -1], length: 12 });
  const sounds = [sound(4, tone(300)), sound(2, tone(300)), sound(6, tone(300))];
  expect(secondsOf(join(sounds, [3, -1]))).toBeCloseTo(12, 3);
});

test("fades meet when they are longer than the sound", async () => {
  const faded = await edit(sound(2, () => 0.5), { type: "fade", in: 10, out: 10, shape: "even" });
  expect(loudest(faded, 0, 0.1)).toBeLessThan(0.06);
  expect(loudest(faded, 0.9, 1.1)).toBeGreaterThan(0.47);
  expect(loudest(faded, 1.9, 2)).toBeLessThan(0.06);
});

test("music goes down under a voice, and comes back", () => {
  const voice = sound(10, (t) => (t >= 4 && t < 6 ? tone(300, 0.3)(t) : 0));
  const music = layer(sound(10, tone(200, 0.4)), { duck: 12 });
  const only = mix([layer(voice, { db: -60 }), music]);
  expect(loudest(only, 1, 2)).toBeCloseTo(0.4, 2);
  const both = mix([layer(voice), music]);
  expect(loudest(both, 1, 2)).toBeCloseTo(0.4, 2);
  // 12 dB less is a quarter.
  expect(loudest(both, 4.5, 5.5)).toBeLessThan(0.41);
  expect(loudest(both, 8, 9)).toBeCloseTo(0.4, 2);
});

test("the level of silence is found above the noise of a recording", () => {
  const noisy = sound(10, (t) => (t % 2 < 1 ? tone(300, 0.3)(t) : 0) + 0.003 * Math.sin(t * 9999));
  const level = quietLevel(noisy);
  expect(level).toBeGreaterThan(-52);
  expect(level).toBeLessThan(-22);
  expect(pausesIn(noisy, level, 0.5, 0.2)).toHaveLength(5);
  // Music without a pause has none.
  expect(silencesIn(sound(5, tone(300, 0.3)), quietLevel(sound(5, tone(300, 0.3))), 0.3)).toEqual([]);
});

test("one part can be reversed, channels swapped, and the peak set", async () => {
  const steps = sound(3, (t) => Math.floor(t) * 0.2 + 0.1);
  const turned = await edit(sound(3, (t) => t / 10), { type: "reverse", span: { start: 1, end: 2 } });
  expect(secondsOf(turned)).toBe(3);
  expect(turned.channels[0]![Math.round(1.25 * RATE)]).toBeCloseTo(0.175, 2);
  expect(turned.channels[0]![Math.round(2.5 * RATE)]).toBeCloseTo(0.25, 2);
  expect(peakOf(await edit(steps, { type: "peak", db: -1 }))).toBeCloseTo(0.891, 2);
  const pair: Pcm = { rate: RATE, channels: [Float32Array.of(1, 1), Float32Array.of(0, 0)] };
  expect((await edit(pair, { type: "swap" })).channels[0]![0]).toBe(0);
  expect((await edit(steps, { type: "stereo" })).channels).toHaveLength(2);
});

test("a cut moves to the quietest moment near it", () => {
  const talk = sound(4, (t) => (t >= 2 && t < 2.1 ? 0 : tone(300)(t)));
  expect(quietNear(talk, 1.95)).toBeCloseTo(2.02, 1);
  expect(quietNear(talk, 1.95)).toBeGreaterThan(2);
});

test("the curve of the equalizer", () => {
  expect(responseOf([0, 0, 0, 0, 0, 6, 0, 0, 0, 0], 1000)).toBeCloseTo(6, 1);
  expect(responseOf([0, 0, 0, 0, 0, 6, 0, 0, 0, 0], 60)).toBeCloseTo(0, 0);
  expect(responseOf([6, 0, 0, 0, 0, 0, 0, 0, 0, 0], 20)).toBeGreaterThan(4);
});

test("keys are named and moved", () => {
  expect([shortKey("A minor"), shortKey("E♭ major"), shortKey("F♯ minor")]).toEqual(["Am", "Eb", "F#m"]);
  expect([movedKey("A minor", 3), movedKey("C major", -1)]).toEqual(["C minor", "B major"]);
});

test("parts of a sound", () => {
  expect(merged([{ start: 3, end: 5 }, { start: 1, end: 2 }, { start: 4, end: 6 }])).toEqual([{ start: 1, end: 2 }, { start: 3, end: 6 }]);
  expect(around([{ start: 1, end: 2 }, { start: 3, end: 10 }], 10)).toEqual([{ start: 0, end: 1 }, { start: 2, end: 3 }]);
  expect(withEdge({ start: 10, end: 20 }, "end", 90, 100, 30)).toEqual({ start: 10, end: 40 });
  expect(withEdge({ start: 10, end: 20 }, "start", 50, 100)).toEqual({ start: 19.95, end: 20 });
});

test("song details out of the name of a file", () => {
  expect(tagsOfName("03 - Adele - Hello.mp3")).toEqual({ track: "3", artist: "Adele", title: "Hello" });
  expect(tagsOfName("Adele - Hello.mp3")).toEqual({ artist: "Adele", title: "Hello" });
  expect(tagsOfName("1-07. My_Song.flac")).toEqual({ disc: "1", track: "7", title: "My Song" });
  expect(tagsOfName("99 Luftballons.mp3")).toEqual({ track: "99", title: "Luftballons" });
});

test("parts that lie over each other are taken out once, in any order", async () => {
  const ramp: Pcm = { rate: RATE, channels: [Float32Array.from({ length: RATE * 10 }, (_, i) => i / (RATE * 20))] };
  const spans = [{ start: 6, end: 8 }, { start: 1, end: 5 }, { start: 2, end: 3 }, { start: 4, end: 6.5 }];
  expect(lengthOfAll(spans)).toBe(7);
  const left = await edit(ramp, { type: "remove", spans });
  expect(secondsOf(left)).toBeCloseTo(3, 1);
  // What is left still goes up all the time, so nothing came twice.
  const at = (seconds: number) => left.channels[0]![Math.round(seconds * RATE)]!;
  expect(at(0.5)).toBeLessThan(at(1.5));
  expect(at(1.5)).toBeCloseTo(8.5 / 20, 2);
});

test("a typed time goes where it was told to, and the other end makes room", () => {
  expect(withTypedEdge({ start: 0, end: 30 }, "start", 60, 180, 30)).toEqual({ start: 60, end: 90 });
  expect(withTypedEdge({ start: 60, end: 90 }, "end", 20, 180, 30)).toEqual({ start: 0, end: 20 });
  expect(withTypedEdge({ start: 10, end: 20 }, "start", 12, 180)).toEqual({ start: 12, end: 20 });
  const last = withTypedEdge({ start: 10, end: 20 }, "start", 999, 180);
  expect(last.end).toBe(180);
  expect(last.start).toBeLessThan(180);
});

test("more than two channels come out on the right sides", () => {
  const one = (value: number) => Float32Array.of(value);
  const sides = (...values: number[]) => toStereo(values.map(one)).map(([value]) => Math.round(value! * 1.6 * 1000) / 1000);
  // Left, right, middle, and the two at the back.
  expect(sides(0, 0, 0, 1, 0)).toEqual([0.707, 0]);
  expect(sides(0, 0, 0, 0, 1)).toEqual([0, 0.707]);
  // With one for the lowest tones, which is left out, and with two more at the sides.
  expect(sides(0, 0, 1, 1, 0, 0)).toEqual([0.707, 0.707]);
  expect(sides(0, 0, 0, 0, 0, 0, 1, 0)).toEqual([0.707, 0]);
  expect(sides(0, 0, 1, 0)).toEqual([0.707, 0]);
});

test("details with an empty field, two artists, or a broken cover are read", async () => {
  const frame = (id: string, text: string) => { const data = text ? concat([Uint8Array.of(3), fromText(text)]) : new Uint8Array(0); return concat([fromText(id), putBe32(data.length), Uint8Array.of(0, 0), data]); };
  const frames = concat([frame("TIT2", ""), frame("TPE1", "Ann\0Bob"), frame("TALB", "Later")]);
  const mp3 = new Blob([fromText("ID3"), Uint8Array.of(4, 0, 0, 0, 0, 0, frames.length), frames, new Uint8Array(400)]);
  expect(await readTags(mp3, "mp3")).toMatchObject({ title: "", artist: "Ann; Bob", album: "Later" });

  const list = ["ARTIST=Ann", "artist=Bob", "TITLE=Song", "METADATA_BLOCK_PICTURE=***"].map(fromText);
  const comments = concat([putLe32(0), putLe32(list.length), ...list.flatMap((text) => [putLe32(text.length), text])]);
  const flac = new Uint8Array(await writeFlac(sound(0.5, tone(440)), 16).arrayBuffer());
  flac[4] = 0;
  const made = new Blob([flac.subarray(0, 42), concat([Uint8Array.of(0x84, 0, 0, comments.length), comments]), flac.subarray(42)]);
  expect(await readTags(made, "flac")).toMatchObject({ title: "Song", artist: "Ann; Bob", cover: null });
});

test("details never take more room than was kept for them", async () => {
  const tags = { ...NO_TAGS, title: "Ünïcode ♪", lyrics: "la ".repeat(3000), cover: new Blob([new Uint8Array(50_000)]) };
  for (const [kind, file] of [["wav", writeWav(sound(0.5, tone(440)), 16)], ["flac", writeFlac(sound(0.5, tone(440)), 16)]] as const) {
    expect((await writeTags(file, kind, tags)).size - file.size).toBeLessThan(roomFor(tags, kind));
  }
});

test("only a track with packets can be copied, and a broken file is still looked at", async () => {
  const track = { config: Uint8Array.of(0x12, 0x10), bytes: 1000 } as SoundTrack;
  expect(canCopy(track)).toBe(true);
  expect(canCopy({ ...track, bytes: 0 })).toBe(false);
  expect(await probe(new Blob([new Uint8Array(20).fill(255)]), "m4a")).toMatchObject({ rate: 48000, copies: false });
  expect(await probe(writeWav(sound(0.1, tone(440), 22050), 24), "wav")).toMatchObject({ rate: 22050, bits: 24 });
});
