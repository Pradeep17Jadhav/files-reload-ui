import { closeSync, ftruncateSync, mkdtempSync, openSync, readFileSync, rmSync, writeSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import * as mp4 from "../../src/engines/video/mp4";
import * as webm from "../../src/engines/video/webm";
import { expect, runTool, test } from "./helpers";

const SAMPLES = "tests/e2e/samples/";
const open = async (page: Page, id: string, ...files: string[]) => {
  await page.goto(`/${id}/`);
  await page.locator('input[type="file"]').first().setInputFiles(files);
};
const time = async (page: Page, name: string, value: string) => { const field = page.getByRole("textbox", { name, exact: true }); await field.fill(value); await field.press("Enter"); };
const scrolls = (page: Page) => page.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - document.documentElement.clientWidth]);

test("trim: says where the cut begins, and cuts there", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  for (const [name, engine] of [["clip.mp4", mp4], ["clip.webm", webm]] as const) {
    await open(page, "trim-video", SAMPLES + name);
    await expect(page.getByText("Nothing is changed yet")).toBeVisible();
    await time(page, "Start", "3");
    await expect(page.getByText(/^The cut begins at 0:02\.\d/)).toBeVisible();
    await time(page, "End", "5");
    await time(page, "Start", "0");
    await expect(page.getByText("Cut exactly at your start and end.")).toBeVisible();
    await time(page, "Start", "3");
    expect((await scrolls(page)).map((far) => far > 0)).toEqual([false, false]);
    const [out] = await runTool(page, "Trim video");
    expect(out!.name).toBe(name.replace(".", "-trimmed."));
    const { seconds, sounds } = await engine.inspect(new Blob([new Uint8Array(out!.data)]));
    expect(Math.abs(seconds - 3)).toBeLessThan(0.25);
    expect(sounds).toBe(1);
  }
});

test("mute: takes the sound out of several videos, and says when there is none", async ({ page }) => {
  await open(page, "mute-video", `${SAMPLES}clip.mp4`, `${SAMPLES}clip.webm`);
  const out = await runTool(page, "Remove the sound");
  expect(out.map(({ name }) => name)).toEqual(["clip-muted.mp4", "clip-muted.webm"]);
  expect((await mp4.inspect(new Blob([new Uint8Array(out[0]!.data)]))).sounds).toBe(0);
  expect((await webm.inspect(new Blob([new Uint8Array(out[1]!.data)]))).sounds).toBe(0);
  await page.goto("/mute-video/");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "quiet.mp4", mimeType: "video/mp4", buffer: out[0]!.data });
  await expect(page.getByText("This video has no sound.").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove the sound" })).toBeDisabled();
});

test("a video that is too large is turned away at once, and the page goes on working", async ({ page }) => {
  // Only says that it is that large, and takes no room on the disk.
  const folder = mkdtempSync(join(tmpdir(), "fr-"));
  const path = join(folder, "huge.webm");
  const file = openSync(path, "w");
  writeSync(file, readFileSync(`${SAMPLES}clip.webm`));
  try {
    ftruncateSync(file, 1_200_000_000);
    // Windows settles its time only then, and WebKit does not read a file whose time changes.
    closeSync(file);
    for (const id of ["trim-video", "mute-video", "extract-audio"]) {
      await open(page, id, path);
      await expect(page.getByText(/^This file is too large to work on in a browser\. Up to 1 GB/)).toBeVisible({ timeout: 5000 });
      await expect(page.locator("video")).toHaveCount(0);
    }
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("the sound of a long video is copied without opening it, and other tools say why they cannot", async ({ page }) => {
  // A phone, where the limit is 10 minutes. The sample has 11.
  await page.addInitScript(() => {
    const ask = window.matchMedia.bind(window);
    window.matchMedia = (query) => (query === "(pointer: coarse)" ? { ...ask(query), matches: true } as MediaQueryList : ask(query));
  });
  await open(page, "extract-audio", `${SAMPLES}long.mp4`);
  await expect(page.getByText("This video is long, so its sound is saved as it is")).toBeVisible();
  const [out] = await runTool(page, "Extract audio");
  expect(out!.name).toBe("long.m4a");
  expect(out!.data.subarray(4, 8).toString()).toBe("ftyp");
  await open(page, "change-volume", `${SAMPLES}long.mp4`);
  await expect(page.getByText("The sound of this video is too long to open in a browser.")).toBeVisible();
});

/** A screen and a microphone that need no permission: a moving picture and a tone. */
const fake = (page: Page, without: "nothing" | "screen" | "microphone" = "nothing") => page.addInitScript((missing) => {
  const own = window as unknown as { streams: MediaStream[] };
  own.streams = [];
  const keep = (stream: MediaStream) => { own.streams.push(stream); return stream; };
  const refuse = () => Promise.reject(new DOMException("No", "NotAllowedError"));
  const devices = navigator.mediaDevices;
  devices.getDisplayMedia = () => {
    if (missing === "screen") return refuse();
    const canvas = Object.assign(document.createElement("canvas"), { width: 320, height: 240 });
    const pen = canvas.getContext("2d")!;
    let n = 0;
    setInterval(() => { pen.fillStyle = `hsl(${n++ * 9} 80% 50%)`; pen.fillRect(0, 0, 320, 240); }, 40);
    return Promise.resolve(keep(canvas.captureStream(25)));
  };
  devices.getUserMedia = () => {
    if (missing === "microphone") return refuse();
    const context = new AudioContext();
    const tone = context.createOscillator();
    const out = context.createMediaStreamDestination();
    tone.connect(out);
    tone.start();
    return Promise.resolve(keep(out.stream));
  };
}, without);
const stillOn = (page: Page) => page.evaluate(() => (window as unknown as { streams: MediaStream[] }).streams.flatMap((stream) => stream.getTracks()).filter(({ readyState }) => readyState === "live").length);

test("recorder: records, stops everything, and the clip can be moved in and trimmed", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Playwright's WebKit for Windows has no recorder.");
  await fake(page);
  await page.goto("/screen-recorder/");
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(page.locator(".record-time")).toHaveText("0:02", { timeout: 20_000 });
  expect(await stillOn(page)).toBe(2);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  const button = page.getByRole("button", { name: "Download", exact: true });
  await expect(button).toBeVisible();
  expect(await stillOn(page)).toBe(0);
  await expect(page.getByText("no sound of the computer")).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect(download.suggestedFilename()).toMatch(/^Screen recording \d{4}-\d\d-\d\d \d\d\.\d\d\.\d\d\.(mp4|webm)$/);
  const clip = new Blob([new Uint8Array(readFileSync((await download.path())!))]);
  const { seconds, sounds } = await (download.suggestedFilename().endsWith("mp4") ? mp4 : webm).inspect(clip);
  expect(seconds).toBeGreaterThan(1.2);
  expect(seconds).toBeLessThan(6);
  expect(sounds).toBe(1);
  await page.getByRole("button", { name: "Trim it" }).click();
  await expect(page).toHaveURL("/trim-video/");
  await expect(page.getByRole("textbox", { name: "Start", exact: true })).toBeVisible();
});

test("recorder: a refusal leaves nothing switched on", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Playwright's WebKit for Windows has no recorder.");
  await fake(page, "microphone");
  await page.goto("/screen-recorder/");
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(page.getByText("The microphone could not be used.")).toBeVisible();
  expect(await stillOn(page)).toBe(0);
  await page.getByRole("switch", { name: "Record my microphone" }).click();
  await page.evaluate(() => { navigator.mediaDevices.getDisplayMedia = () => Promise.reject(new DOMException("No", "NotAllowedError")); });
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(page.getByText("Nothing was shared, so nothing was recorded.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start recording" })).toBeEnabled();
});

test("recorder: a browser that cannot do it says so", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, "mediaDevices", { value: { enumerateDevices: () => Promise.resolve([]) } }); });
  await page.goto("/screen-recorder/");
  await expect(page.getByText("This browser cannot record the screen")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start recording" })).toBeDisabled();
});
