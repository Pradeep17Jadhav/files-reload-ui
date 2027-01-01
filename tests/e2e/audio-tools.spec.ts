import type { Page } from "@playwright/test";
import { wav } from "./fixtures";
import { expect, test } from "./helpers";

async function open(page: Page, id: string, ...names: string[]) {
  await page.goto(`/${id}/`);
  // WebKit for Windows has no sound at all.
  test.skip(await page.evaluate(() => typeof OfflineAudioContext === "undefined"), "This browser build has no Web Audio.");
  await page.locator('input[type="file"]').first().setInputFiles(names.map((name) => ({ name, mimeType: "audio/wav", buffer: wav(5, name.startsWith("stereo") ? 2 : 1) })));
  await expect(page.getByText("0:05").first()).toBeVisible();
}
const secondsIn = (text: string): number => {
  const [minutes, seconds] = text.split("/").at(-1)!.trim().split(":").map(Number);
  return minutes! * 60 + seconds!;
};
/** The place and the length beside the play button. */
const clock = (page: Page) => page.locator(".player-bar .wave-time").first();
/** Runs the tool, and gives the length of the result as the player shows it. */
async function length(page: Page, run: string): Promise<number> {
  await page.getByRole("button", { name: run, exact: true }).last().click();
  await expect(page.locator(".results")).toBeVisible();
  await expect(clock(page)).toBeVisible();
  return secondsIn(await clock(page).innerText());
}
/** Drags over the wave, from one share of its width to another. */
async function drag(page: Page, from: number, to: number) {
  const box = (await page.locator(".wave-main").boundingBox())!;
  const y = box.y + box.height * 0.75;
  await page.mouse.move(box.x + box.width * from, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * to, y, { steps: 5 });
  await page.mouse.up();
}
const options = (page: Page) => page.getByText("Options", { exact: true }).click();

test("trim audio: a typed part, and a part that is cut out", async ({ page }) => {
  await open(page, "trim-audio", "a.wav");
  await page.getByRole("textbox", { name: "Start" }).fill("1");
  await page.getByRole("textbox", { name: "End" }).fill("3.5");
  await page.keyboard.press("Enter");
  expect(await length(page, "Save selection")).toBeCloseTo(2.5, 1);
  await options(page);
  await page.getByText("Delete selection", { exact: true }).click();
  await page.getByRole("textbox", { name: "Start" }).fill("1");
  await page.getByRole("textbox", { name: "End" }).fill("3.5");
  await page.keyboard.press("Enter");
  expect(await length(page, "Delete and save")).toBeCloseTo(2.5, 1);
});

test("trim audio: dragging, clicking and keys", async ({ page }) => {
  await open(page, "trim-audio", "a.wav");
  await drag(page, 0.2, 0.6);
  await expect(page.locator(".select-size")).toHaveText(/0:02\.0/);
  const box = (await page.locator(".wave-main").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.75);
  await expect(clock(page)).toHaveText(/^0:02\.0/);
  await page.keyboard.press("i");
  await expect(page.locator(".select-size")).toHaveText(/0:01\.0/);
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause a.wav" })).toBeVisible();
});

test("join and mix: lengths", async ({ page }) => {
  await open(page, "join-audio", "a.wav", "b.wav");
  await page.getByRole("slider", { name: "Crossfade" }).fill("2");
  expect(await length(page, "Join")).toBeCloseTo(8, 1);
  await open(page, "mix-audio", "a.wav", "b.wav");
  expect(await length(page, "Mix")).toBeCloseTo(5, 1);
});

for (const [format, extension] of [["MP3", "mp3"], ["FLAC", "flac"], ["OGG", "ogg"], ["WAV", "wav"]] as const) {
  test(`convert audio to ${format}`, async ({ page }) => {
    await open(page, "convert-audio", "a.wav");
    await page.getByRole("button", { name: /^Format/ }).click();
    await page.getByRole("option", { name: format, exact: true }).click();
    expect(await length(page, "Convert")).toBeCloseTo(5, 0);
    await expect(page.locator(".result-list")).toContainText(`a.${extension}`);
  });
}

test("compress audio: below a size", async ({ page }) => {
  await open(page, "compress-audio", "a.wav");
  await page.getByText("To a file size", { exact: true }).click();
  await page.getByRole("spinbutton", { name: "Largest size" }).fill("0.1");
  await page.getByRole("spinbutton", { name: "Largest size" }).press("Tab");
  await length(page, "Compress");
  await expect(page.locator(".result-list strong")).toHaveText(/^\d+ KB$/);
});

test("change speed, and remove silence", async ({ page }) => {
  await open(page, "change-speed", "a.wav");
  await page.getByText("2×", { exact: true }).click();
  expect(await length(page, "Change speed")).toBeCloseTo(2.5, 1);
  await open(page, "remove-silence", "a.wav");
  expect(await length(page, "Remove silence")).toBeCloseTo(4.2, 1);
});

/** What to change first, where a tool starts with nothing to do. */
const CHANGES: Record<string, (page: Page) => Promise<void>> = {
  "change-volume": async (page) => { await page.getByRole("slider", { name: "Volume", exact: true }).fill("6"); },
  "change-pitch": (page) => page.getByRole("button", { name: "Increase" }).first().click(),
  equalizer: (page) => page.getByText("Bass boost", { exact: true }).click(),
};
for (const [id, run] of [["change-volume", "Change volume"], ["change-pitch", "Change pitch"], ["fade-audio", "Add fades"], ["reverse-audio", "Reverse"], ["equalizer", "Apply equalizer"], ["stereo-to-mono", "Convert to mono"]] as const) {
  test(`${id} keeps the length`, async ({ page }) => {
    await open(page, id, "stereo.wav");
    if (CHANGES[id]) {
      await expect(page.getByRole("button", { name: run, exact: true }).last()).toBeDisabled();
      await CHANGES[id](page);
    }
    expect(await length(page, run)).toBeCloseTo(5, 1);
  });
}

test("split audio at a silence, and song details", async ({ page }) => {
  await open(page, "split-audio", "a.wav");
  await page.getByRole("button", { name: /^Where to split/ }).click();
  await page.getByRole("option", { name: "At every silence" }).click();
  await expect(page.getByRole("textbox", { name: /^Name of part/ })).toHaveCount(2);
  await page.getByRole("textbox", { name: "Name of part 2" }).fill("Ending");
  await length(page, "Split");
  await expect(page.locator(".result-list li")).toHaveCount(2);
  await expect(page.locator(".result-list")).toContainText("Ending.wav");
  await open(page, "song-details", "a.wav");
  await page.getByRole("textbox", { name: "Title" }).fill("My song");
  await length(page, "Save details");
});

test("equalizer: a preset of your own is still there after a reload", async ({ page }) => {
  await open(page, "equalizer", "a.wav");
  await page.getByText("Treble boost", { exact: true }).click();
  await page.getByRole("textbox", { name: "Name of the preset" }).fill("Mine");
  await page.getByRole("button", { name: "Save preset" }).click();
  await open(page, "equalizer", "a.wav");
  await page.getByRole("button", { name: "Mine", exact: true }).click();
  await expect(page.getByRole("button", { name: "Treble boost", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("mono to stereo, and a part that is reversed", async ({ page }) => {
  await open(page, "stereo-to-mono", "a.wav");
  await expect(page.getByRole("button", { name: "Convert to mono", exact: true }).last()).toBeDisabled();
  await page.getByText("Stereo, from mono", { exact: true }).click();
  expect(await length(page, "Convert to stereo")).toBeCloseTo(5, 1);
  await open(page, "reverse-audio", "a.wav");
  await page.getByText("Only a part", { exact: true }).click();
  await drag(page, 0.1, 0.3);
  expect(await length(page, "Reverse")).toBeCloseTo(5, 1);
});

test("an edit still works after the sound was played", async ({ page }) => {
  await open(page, "trim-audio", "a.wav");
  await page.getByRole("button", { name: "Play a.wav" }).click();
  await expect(clock(page)).not.toHaveText(/^0:00\.0/);
  await page.getByRole("button", { name: "Pause a.wav" }).click();
  await page.getByRole("textbox", { name: "Start" }).fill("4");
  await page.keyboard.press("Enter");
  expect(await length(page, "Save selection")).toBeCloseTo(1, 1);
});

test("fades as long as the sound can be heard, and the volume comes back as it was", async ({ page }) => {
  await open(page, "fade-audio", "a.wav");
  for (const name of ["Fade in", "Fade out"]) { await page.getByRole("spinbutton", { name }).fill("15"); await page.keyboard.press("Tab"); }
  await page.getByRole("button", { name: "Play a.wav" }).click();
  await expect(clock(page)).not.toHaveText(/^0:00\.0/);
  const volume = page.getByRole("slider", { name: "Volume here" });
  await volume.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(volume).not.toHaveValue("100");
  const before = await volume.inputValue();
  await page.getByRole("button", { name: "Mute" }).click();
  await page.getByRole("button", { name: "Sound on" }).click();
  await expect(volume).toHaveValue(before);
});
