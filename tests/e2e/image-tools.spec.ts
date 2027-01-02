import { readFileSync, statSync } from "node:fs";
import type { Page } from "@playwright/test";
import { BLUE, expect, goOn, GREEN, near, needsDrawing, openTool, readImage, readPdf, RED, results, runTool, test, YELLOW, editAgain } from "./helpers";

test.beforeEach(({ page }) => needsDrawing(page));

const QUARTERS: [number, number][] = [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]];
const choose = async (page: Page, label: string, option: string) => {
  await page.getByRole("button", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
};
const number = async (page: Page, label: string, value: number) => {
  await page.getByLabel(label, { exact: true }).fill(String(value));
  await page.keyboard.press("Tab");
};

const FORMATS = [
  ["JPG", "jpg", "image/jpeg"], ["PNG", "png", "image/png"], ["WebP", "webp", "image/webp"], ["AVIF", "avif", "image/avif"],
  ["GIF", "gif", "image/gif"], ["BMP", "bmp", "image/bmp"], ["TIFF", "tiff", "image/tiff"], ["ICO (icon)", "ico", "image/x-icon"], ["JPEG XL", "jxl", "image/jxl"],
] as const;

for (const [label, extension] of FORMATS) {
  test(`convert to ${label} and back`, async ({ page }) => {
    await openTool(page, "convert-image", [extension === "png" ? "quarters.jpg" : "quarters.png"]);
    await choose(page, "Format", label);
    const [there] = await runTool(page, "Convert");
    expect(there!.name).toBe(`quarters.${extension}`);
    const back = extension === "png" ? "JPG" : "PNG";
    await page.goto("/convert-image/");
    await page.locator('input[type="file"]').first().setInputFiles({ name: there!.name, mimeType: "", buffer: there!.data });
    await expect(page.getByText("Reading…")).toHaveCount(0);
    await choose(page, "Format", back);
    const [again] = await runTool(page, "Convert");
    const image = await readImage(page, again!.data, back === "PNG" ? "image/png" : "image/jpeg", QUARTERS);
    // An icon is square, with the picture in the middle and clear space over and under it.
    if (extension === "ico") expect([image.width, image.height]).toEqual([48, 48]);
    else {
      expect([image.width, image.height]).toEqual([400, 300]);
      [RED, GREEN, BLUE, YELLOW].forEach((color, i) => near(image.colors[i], color));
    }
  });
}

test("convert an SVG at a chosen width, without running its script", async ({ page }) => {
  await openTool(page, "convert-image", ["drawing.svg"]);
  await number(page, "Width to draw at", 1000);
  await expect(page.getByText("1000 × 750").first()).toBeVisible();
  const [out] = await runTool(page, "Convert");
  const image = await readImage(page, out!.data, "image/jpeg", [[0.2, 0.5], [0.8, 0.5]]);
  expect([image.width, image.height]).toEqual([1000, 750]);
  near(image.colors[0], RED);
  near(image.colors[1], BLUE);
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
});

const heic = async (page: Page, id: string, name: string) => {
  await page.goto(`/${id}/`);
  await page.locator('input[type="file"]').first().setInputFiles(`tests/e2e/samples/${name}.heic`);
  await expect(page.getByText(/^HEIC · /)).toBeVisible();
  await expect(page.getByText("Reading…")).toHaveCount(0);
};

test("HEIC photos: colors, which way is up, and photo details", async ({ page }) => {
  for (const [name, width, height, corners] of [
    ["photo", 400, 300, [RED, GREEN, BLUE, YELLOW]],
    ["sideways", 300, 400, [BLUE, RED, YELLOW, GREEN]],
    ["p3", 400, 300, [RED, GREEN, BLUE, YELLOW]],
  ] as const) {
    await heic(page, "convert-image", name);
    await choose(page, "Format", "PNG");
    const [out] = await runTool(page, "Convert");
    const image = await readImage(page, out!.data, "image/png", QUARTERS);
    expect([image.width, image.height], name).toEqual([width, height]);
    corners.forEach((color, i) => near(image.colors[i], color, 14));
  }
  await heic(page, "remove-metadata", "photo");
  await expect(page.getByText("None of these files")).toHaveCount(0);
  const [clean] = await runTool(page, "Remove details");
  expect(clean!.name).toBe("photo-clean.jpg");
  expect(clean!.data.includes("SecretCam")).toBe(false);
});

test("HEIC photos: into a PDF, and a damaged one", async ({ page }) => {
  await heic(page, "images-to-pdf", "photo");
  const [pdf] = await runTool(page, "Create PDF");
  near((await readPdf(pdf!.data)).pixel(0, 0.25, 0.25), RED);
  await page.goto("/convert-image/");
  const half = readFileSync("tests/e2e/samples/photo.heic").subarray(0, 1200);
  await page.locator('input[type="file"]').first().setInputFiles({ name: "half.heic", mimeType: "image/heic", buffer: half });
  await expect(page.getByText("This file is damaged")).toBeVisible();
});

test("compress image by quality and to a size", async ({ page }) => {
  await openTool(page, "compress-image", ["noise.jpg"]);
  const before = statSync("tests/.files/noise.jpg").size;
  const [out] = await runTool(page, "Compress");
  expect(out!.data.length).toBeLessThan(before * 0.6);
  await editAgain(page);
  await page.getByText("To a file size", { exact: true }).click();
  await number(page, "Largest size", 50);
  const [small] = await runTool(page, "Compress");
  expect(small!.data.length).toBeLessThanOrEqual(50_000);
});

/** A picture with thousands of colors, a clear left part and a soft edge. */
const photoPng = async (page: Page) => Buffer.from(await page.evaluate(() => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [600, 400];
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(600, 400);
  for (let i = 0; i < 240_000; i++) {
    const [x, y] = [i % 600, Math.floor(i / 600)];
    image.data.set([x / 3, y / 2, (x + y) / 5 + (i * 7919) % 23, Math.max(0, Math.min(255, (x - 100) * 3))], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png").split(",")[1]!;
}), "base64");

test("compress image makes a PNG much smaller, by quality and to a size, and clear parts stay clear", async ({ page }) => {
  await page.goto("/compress-image/");
  const buffer = await photoPng(page);
  await page.locator('input[type="file"]').first().setInputFiles({ name: "photo.png", mimeType: "image/png", buffer });
  const [out] = await runTool(page, "Compress");
  expect(out!.data.length).toBeLessThan(buffer.length * 0.6);
  expect(out!.data[25], "one byte for each pixel").toBe(3);
  await expect(page.getByText("This PNG now has fewer colors")).toBeVisible();
  const { colors } = await readImage(page, out!.data, "image/png", [[0.05, 0.5], [0.95, 0.5]]);
  expect(colors[0]![3]).toBe(0);
  near(colors[1], [190, 100, 165], 30);
  await editAgain(page);
  await page.getByRole("slider", { name: "Quality" }).fill("100");
  const [whole] = await runTool(page, "Compress");
  expect(whole!.data[25]).toBe(6);
  await editAgain(page);
  await page.getByText("To a file size", { exact: true }).click();
  await number(page, "Largest size", 30);
  const [small] = await runTool(page, "Compress");
  expect(small!.data.length).toBeLessThanOrEqual(30_000);
});

test("compress image keeps an original that is already small", async ({ page }) => {
  await openTool(page, "compress-image", ["quarters.jpg"]);
  await page.getByRole("slider", { name: "Quality" }).fill("100");
  const [out] = await runTool(page, "Compress");
  expect(out!.data.equals(readFileSync("tests/.files/quarters.jpg"))).toBe(true);
  await expect(page.getByText("already small")).toBeVisible();
});

test("resize image, one and many", async ({ page }) => {
  await openTool(page, "resize-image", ["quarters.jpg"]);
  await number(page, "Width", 200);
  await expect(page.getByLabel("Height", { exact: true })).toHaveValue("150");
  const [out] = await runTool(page, "Resize");
  const image = await readImage(page, out!.data, "image/jpeg", QUARTERS);
  expect([image.width, image.height]).toEqual([200, 150]);
  near(image.colors[0], RED);

  await openTool(page, "resize-image", ["quarters.jpg", "phone.jpg"]);
  await page.getByText("Percent", { exact: true }).click();
  await page.getByRole("slider", { name: "Scale" }).fill("50");
  const both = await runTool(page, "Resize");
  const sizes = await Promise.all(both.map(async ({ data }) => { const { width, height } = await readImage(page, data, "image/jpeg"); return [width, height]; }));
  expect(sizes).toEqual([[200, 150], [150, 200]]);
});

test("crop image to exact pixels and to a circle", async ({ page }) => {
  await openTool(page, "crop-image", ["quarters.png"]);
  for (const [label, value] of [["Left", 0], ["Top", 0], ["Width", 100], ["Height", 80]] as const) await number(page, label, value);
  const [out] = await runTool(page, "Crop");
  const image = await readImage(page, out!.data, "image/png", QUARTERS);
  expect([image.width, image.height]).toEqual([100, 80]);
  image.colors.forEach((color) => near(color, RED));
  await editAgain(page);
  await page.getByRole("button", { name: "Circle", exact: true }).click();
  const [circle] = await runTool(page, "Crop");
  const round = await readImage(page, circle!.data, "image/png", [[0, 0], [0.5, 0.5]]);
  expect(round.width).toBe(round.height);
  expect(round.colors[0]![3]).toBe(0);
  expect(round.colors[1]![3]).toBe(255);
});

test("crop image keeps its shape when a typed size is too large for the picture", async ({ page }) => {
  await openTool(page, "crop-image", ["quarters.png"]);
  await page.getByRole("button", { name: "1:1", exact: true }).click();
  await number(page, "Width", 5000);
  const [out] = await runTool(page, "Crop");
  const image = await readImage(page, out!.data, "image/png");
  expect([image.width, image.height]).toEqual([300, 300]);
});

test("rotate image by quarters, flips and any angle", async ({ page }) => {
  await openTool(page, "rotate-image", ["quarters.png"]);
  await page.getByRole("button", { name: "Turn right" }).click();
  const [out] = await runTool(page, "Rotate");
  const image = await readImage(page, out!.data, "image/png", QUARTERS);
  expect([image.width, image.height]).toEqual([300, 400]);
  [BLUE, RED, YELLOW, GREEN].forEach((color, i) => near(image.colors[i], color, 0));
  await editAgain(page);
  await page.getByRole("slider", { name: "Straighten" }).fill("10");
  const [free] = await runTool(page, "Rotate");
  expect((await readImage(page, free!.data, "image/png", [[0, 0]])).colors[0]![3]).toBe(0);
});

test("round corners offers formats that fit the background", async ({ page }) => {
  await openTool(page, "round-corners", ["quarters.jpg"]);
  await page.getByRole("button", { name: "Format", exact: true }).click();
  await expect(page.getByRole("option")).toHaveText(["PNG", "WebP", "AVIF", "TIFF", "ICO (icon)", "JPEG XL"]);
  await page.keyboard.press("Escape");
  const [clear] = await runTool(page, "Round corners");
  expect(clear!.name).toBe("quarters-rounded.png");
  const image = await readImage(page, clear!.data, "image/png", [[0, 0], [0.5, 0.02]]);
  expect(image.colors.map((color) => color[3])).toEqual([0, 255]);
  await editAgain(page);
  await page.getByText("Solid color", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Format", exact: true })).toHaveText(/Same as original/);
  const [solid] = await runTool(page, "Round corners");
  expect(solid!.name).toBe("quarters-rounded.jpg");
  near((await readImage(page, solid!.data, "image/jpeg", [[0, 0]])).colors[0], [255, 255, 255]);
});

test("watermark image with text and with a logo", async ({ page }) => {
  await openTool(page, "watermark-image", ["quarters.png"]);
  await page.getByRole("textbox", { name: "Text to show" }).fill("© Test");
  const [text] = await runTool(page, "Add watermark");
  expect(text!.data.equals(readFileSync("tests/.files/quarters.png"))).toBe(false);
  await editAgain(page);
  await page.locator(".options").getByText("Image", { exact: true }).click();
  await page.locator('.options input[type="file"]').setInputFiles("tests/.files/drawing.svg");
  await page.getByRole("slider", { name: "Opacity" }).fill("100");
  await page.getByTitle("Top left").click();
  const [logo] = await runTool(page, "Add watermark");
  near((await readImage(page, logo!.data, "image/png", [[0.35, 0.2]])).colors[0], BLUE);
});

test("photo details go away without touching the picture, or stay when asked", async ({ page }) => {
  const original = readFileSync("tests/.files/details.jpg");
  expect(original.includes("SecretCam")).toBe(true);
  await openTool(page, "remove-metadata", ["details.jpg", "phone.jpg"]);
  const [clean, phone] = await runTool(page, "Remove details");
  expect(clean!.data.includes("SecretCam")).toBe(false);
  expect(clean!.data.equals(readFileSync("tests/.files/quarters.jpg"))).toBe(true); // Bit for bit the picture without them.
  expect(phone!.data.includes("SecretCam")).toBe(false);
  const { width, height } = await readImage(page, phone!.data, "image/jpeg");
  expect([width, height]).toEqual([300, 400]); // Still the right way up.

  await openTool(page, "resize-image", ["phone.jpg"]);
  await number(page, "Width", 150);
  await page.getByRole("switch", { name: "Remove photo details" }).click();
  const [kept] = await runTool(page, "Resize");
  expect(kept!.data.includes("SecretCam")).toBe(true);
  const turned = await readImage(page, kept!.data, "image/jpeg", QUARTERS);
  expect([turned.width, turned.height]).toEqual([150, 200]); // Not turned twice.
});

test("edits in a row are done on the original, and removed details stay away", async ({ page }) => {
  await openTool(page, "resize-image", ["details.jpg"]);
  await page.getByText("Percent", { exact: true }).click();
  await page.getByRole("slider", { name: "Scale" }).fill("50");
  await page.getByRole("button", { name: "Resize", exact: true }).click();
  await goOn(page, "Rotate image");
  await page.getByRole("button", { name: "Turn right" }).click();
  await page.getByRole("switch", { name: "Remove photo details" }).click();
  await page.getByRole("button", { name: "Rotate", exact: true }).click();
  const [out] = await results(page);
  expect(out!.name).toBe("details-resized-rotated.jpg");
  const image = await readImage(page, out!.data, "image/jpeg", QUARTERS);
  expect([image.width, image.height]).toEqual([150, 200]);
  near(image.colors[0], BLUE);
  expect(out!.data.includes("SecretCam")).toBe(false);
});
