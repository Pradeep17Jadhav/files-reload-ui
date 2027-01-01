import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import * as mp4 from "../../src/engines/video/mp4";
import { assemble } from "../../src/engines/video/pieces";
import { keyBefore } from "../../src/engines/video/types";
import * as webm from "../../src/engines/video/webm";
import { videoEnding } from "../../src/lib/names";

/** Six seconds, with a picture that can begin a cut every two. */
const clip = (name: string) => new Blob([readFileSync(`tests/e2e/samples/${name}`)]);
const KINDS = [["clip.mp4", mp4], ["clip-parts.mp4", mp4], ["clip.webm", webm]] as const;
const silent = () => {};
const near = (value: number, wanted: number) => expect(Math.abs(value - wanted), `${value} is not ${wanted}`).toBeLessThan(0.25);
/** What fails inside a video is told by a code. */
const failing = (work: Promise<unknown>) => work.then(() => "nothing", (error: Error) => error.message);

test("a video is known from its index", async () => {
  for (const [name, engine] of KINDS) {
    const { seconds, keys, sounds } = await engine.inspect(clip(name));
    near(seconds, 6);
    expect(keys.length, name).toBe(3);
    [0, 2, 4].forEach((time, i) => near(keys[i]!, time));
    expect(sounds).toBe(1);
  }
});

test("a cut begins at the last picture that can begin one, and ends where it was asked to", async () => {
  expect([0, 1.9, 2, 3.5, 99].map((time) => keyBefore([0, 2, 4], time))).toEqual([0, 0, 2, 2, 4]);
  for (const [name, engine] of KINDS) {
    const cut = await engine.cut(clip(name), { span: { start: 3, end: 5 }, picture: true, sound: true }, silent);
    const { seconds, keys, sounds } = await engine.inspect(cut);
    near(seconds, 3);
    expect([keys.length, sounds], name).toEqual([2, 1]);
    expect(cut.size).toBeLessThan(clip(name).size);
  }
});

test("without its sound, nothing of it stays in the file, and the sound can be had alone", async () => {
  for (const [name, engine] of KINDS) {
    const whole = clip(name);
    const mute = await engine.cut(whole, { span: null, picture: true, sound: false }, silent);
    const sound = await engine.cut(whole, { span: null, picture: false, sound: true }, silent);
    expect((await engine.inspect(mute)).sounds).toBe(0);
    expect(mute.size + sound.size, name).toBeLessThan(whole.size + 4000);
    expect(await failing(engine.cut(mute, { span: null, picture: false, sound: true }, silent))).toBe("no-sound");
    expect(await failing(engine.inspect(sound))).toBe("no-video");
  }
});

test("damaged videos are told, and never hang", async () => {
  for (const [name, engine] of KINDS) {
    const bytes = readFileSync(`tests/e2e/samples/${name}`);
    for (const size of [20, 200, 5000, 30_000]) await failing(engine.inspect(new Blob([bytes.subarray(0, size)])));
    let seed = 7;
    for (let round = 0; round < 60; round++) {
      const broken = Buffer.from(bytes);
      for (let i = 0; i < 20; i++) { seed = (seed * 48271) % 2147483647; broken[seed % broken.length] = seed % 256; }
      await failing(engine.cut(new Blob([broken]), { span: { start: 1, end: 4 }, picture: true, sound: true }, silent));
    }
  }
  expect(await failing(mp4.inspect(new Blob(["no video at all, only words"])))).toBe("damaged");
}, 30_000);

test("files are put together from new bytes and places in the old one", async () => {
  const old = Uint8Array.from({ length: 3_000_000 }, (_, i) => (i * 31) % 251);
  const pieces = [new Uint8Array([1, 2]), { at: 10, size: 5 }, { at: 15, size: 5 }, { at: 100, size: 2_000_000 }, new Uint8Array([3]), { at: 50, size: 3 }];
  const made = new Uint8Array(await (await assemble(new Blob([old]), pieces, "video/mp4", silent)).arrayBuffer());
  const wanted = Buffer.concat([Buffer.from([1, 2]), old.subarray(10, 20), old.subarray(100, 2_000_100), Buffer.from([3]), old.subarray(50, 53)]);
  expect(Buffer.from(made).equals(wanted)).toBe(true);
});

test("a video keeps the ending of its name", () => {
  expect([videoEnding("a.MKV", "webm"), videoEnding("a.webm", "webm"), videoEnding("a.m4v", "mp4"), videoEnding("a.mov", "mov")]).toEqual(["mkv", "webm", "m4v", "mov"]);
});
