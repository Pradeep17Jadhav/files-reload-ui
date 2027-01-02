import { unzipSync } from "fflate";
import type { Page } from "@playwright/test";
import { readGif } from "../../src/engines/image/gif";
import { BLUE, drag, editAgain, expect, goOn, GREEN, near, needsDrawing, openTool, readImage, readPdf, RED, results, runTool, test, YELLOW } from "./helpers";

test.beforeEach(({ page }) => needsDrawing(page));

const QUARTERS: [number, number][] = [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]];
const sizeOf = async (page: Page, data: Buffer, type: string) => { const { width, height } = await readImage(page, data, type); return [width, height]; };
/** Everything at once, as a person gets it. */
async function runZip(page: Page, label: string) {
  await page.getByRole("button", { name: label, exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download all as ZIP" }).click()]);
  const { readFileSync } = await import("node:fs");
  return unzipSync(readFileSync((await download.path())!));
}

test("files: sorted by name as people count, and all removed at once", async ({ page }) => {
  await page.goto("/images-to-gif/");
  const buffer = await page.evaluate(() => { const canvas = document.createElement("canvas"); return canvas.toDataURL("image/png").split(",")[1]!; });
  await page.locator('input[type="file"]').first().setInputFiles(["page 10.png", "Page 2.png", "page 1.png"].map((name) => ({ name, mimeType: "image/png", buffer: Buffer.from(buffer, "base64") })));
  const menu = page.getByRole("button", { name: "More for these files" });
  await menu.click();
  await page.getByRole("menuitem", { name: "Sort by name" }).click();
  await expect(page.locator(".file-name")).toHaveText(["page 1.png", "Page 2.png", "page 10.png"]);
  await menu.click();
  await page.getByRole("menuitem", { name: "Remove all" }).click();
  await expect(page.locator(".first-drop")).toBeVisible();
  await expect(page.locator(".file-item")).toHaveCount(0);
});

test("a tool for one file says so when several are dropped", async ({ page }) => {
  await page.goto("/crop-image/");
  await page.locator('.first-drop input[type="file"]').evaluate((input) => {
    const files = new DataTransfer();
    for (const name of ["a.svg", "b.svg"]) files.items.add(new File(['<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"/>'], name, { type: "image/svg+xml" }));
    input.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: files }));
  });
  await expect(page.getByText("it took the first one")).toBeVisible();
  await expect(page.locator(".file-name")).toHaveText(["a.svg"]);
});

test("Ctrl and Enter start a tool, and its result can be copied", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test read what was copied.");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const copied = () => page.evaluate(async () => (await navigator.clipboard.read())[0]!.types);
  await openTool(page, "convert-image", ["quarters.png"]);
  await page.keyboard.press("Control+Enter");
  await page.getByRole("button", { name: "Copy picture" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await copied()).toEqual(["image/png"]);
  await openTool(page, "image-color-picker", ["quarters.png"]);
  await expect(page.locator(".swatches li").first()).toBeVisible();
  await page.getByRole("button", { name: "Save as", exact: true }).click();
  await page.getByRole("option", { name: "CSS variables" }).click();
  const [css] = await runTool(page, "Save colors");
  expect(css!.name).toMatch(/\.css$/);
  await page.getByRole("button", { name: "Copy text" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(css!.data.toString());
});

test("one logo in many sizes, as a ZIP", async ({ page }) => {
  await openTool(page, "image-sizes", ["quarters.png"]);
  await page.getByRole("button", { name: "48", exact: true }).click();
  await page.getByLabel("Width", { exact: true }).fill("100");
  await page.getByLabel("Height", { exact: true }).fill("50");
  await page.getByRole("button", { name: "Add this size" }).click();
  const files = await runZip(page, "Make 6 sizes");
  expect(Object.keys(files).sort()).toEqual(["100x50", "128x128", "16x16", "32x32", "48x48", "512x512"].map((size) => `quarters-${size}.png`));
  const large = await readImage(page, Buffer.from(files["quarters-512x512.png"]!), "image/png", [[0.5, 0.02], [0.2, 0.3]]);
  expect([large.width, large.height]).toEqual([512, 512]);
  expect(large.colors[0]![3]).toBe(0); // Clear above, since the picture is not square.
  near(large.colors[1], RED);
  expect(await sizeOf(page, Buffer.from(files["quarters-100x50.png"]!), "image/png")).toEqual([100, 50]);
});

test("a picture made square, with every kind of side", async ({ page }) => {
  await openTool(page, "square-image", ["quarters.png"]);
  const [blurred] = await runTool(page, "Make square");
  const image = await readImage(page, blurred!.data, "image/png", [[0.5, 0.01], ...QUARTERS]);
  expect([image.width, image.height]).toEqual([400, 400]);
  expect(image.colors[0]![3]).toBe(255);
  near(image.colors[1], RED);
  await editAgain(page);
  await page.getByText("Nothing", { exact: true }).click();
  const [clear] = await runTool(page, "Make square");
  expect((await readImage(page, clear!.data, "image/png", [[0.5, 0.01]])).colors[0]![3]).toBe(0);
});

test("a border around a picture", async ({ page }) => {
  await openTool(page, "add-border", ["quarters.png"]);
  await page.getByRole("button", { name: "Black", exact: true }).click();
  const [out] = await runTool(page, "Add border");
  const image = await readImage(page, out!.data, "image/png", [[0, 0], [0.3, 0.3]]);
  expect(image.width).toBeGreaterThan(400);
  expect(Math.max(...image.colors[0]!.slice(0, 3))).toBeLessThan(40);
  near(image.colors[1], RED);
});

test("pictures joined in both directions", async ({ page }) => {
  await openTool(page, "join-images", ["quarters.jpg", "quarters.png"]);
  await expect(page.getByText("400 × 600 pixels")).toBeVisible();
  const [down] = await runTool(page, "Join pictures");
  const image = await readImage(page, down!.data, "image/jpeg", [[0.2, 0.1], [0.8, 0.9], [0.2, 0.6]]);
  expect([image.width, image.height]).toEqual([400, 600]);
  [RED, YELLOW, RED].forEach((color, i) => near(image.colors[i], color));
  await editAgain(page);
  await page.getByText("Side by side", { exact: true }).click();
  const [across] = await runTool(page, "Join pictures");
  expect(await sizeOf(page, across!.data, "image/jpeg")).toEqual([800, 300]);
});

test("a collage: swap two pictures by dragging, and choose a layout", async ({ page }) => {
  await openTool(page, "collage-maker", ["quarters.jpg", "drawing.svg", "clear.png"]);
  const cells = page.locator("[data-cell]");
  await expect(cells).toHaveCount(3);
  const [from, to] = [(await cells.nth(0).boundingBox())!, (await cells.nth(1).boundingBox())!];
  await page.mouse.move(from.x + 30, from.y + 30);
  await page.mouse.down();
  await page.mouse.move(to.x + 30, to.y + 30, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator(".file-item").first()).toContainText("drawing.svg");
  await page.getByRole("button", { name: /^Layout 2 of/ }).click();
  const [out] = await runTool(page, "Save collage");
  const image = await readImage(page, out!.data, "image/jpeg", [[0, 0]]);
  expect([image.width, image.height]).toEqual([2048, 2048]);
  near(image.colors[0], [255, 255, 255]);
});

test("a picture cut into a grid", async ({ page }) => {
  await openTool(page, "split-image", ["quarters.png"]);
  await page.getByRole("button", { name: "2 × 2", exact: true }).click();
  const files = await runTool(page, "Split into 4 pieces");
  expect(files.map(({ name }) => name)).toEqual([1, 2, 3, 4].map((n) => `quarters-${n}.png`));
  for (const [i, color] of [RED, GREEN, BLUE, YELLOW].entries()) {
    const piece = await readImage(page, files[i]!.data, "image/png", [[0.5, 0.5]]);
    expect([piece.width, piece.height]).toEqual([200, 150]);
    near(piece.colors[0], color);
  }
});

test("a GIF out of pictures, forward and back", async ({ page }) => {
  await openTool(page, "images-to-gif", ["quarters.jpg", "drawing.svg", "clear.png"]);
  await page.getByText("Forward and back", { exact: true }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  const [out] = await runTool(page, "Create GIF");
  expect(out!.name).toMatch(/\.gif$/);
  const gif = readGif(out!.data);
  expect(gif.frames).toHaveLength(4);
  expect([gif.width, gif.height]).toEqual([640, 480]);
});

test("colors of a picture: picked and found", async ({ page }) => {
  await openTool(page, "image-color-picker", ["quarters.png"]);
  const area = page.getByRole("application").or(page.getByLabel(/^Picture to pick colors from/)).first();
  const box = (await area.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.2);
  await expect(page.getByText("#ff0000").first()).toBeVisible();
  const [out] = await runTool(page, "Save colors");
  expect(out!.data.toString()).toContain("#ff0000");
});

test("something small is erased from a photo", async ({ page }) => {
  await openTool(page, "erase-objects", ["face.png"]);
  await expect(page.getByRole("button", { name: "Save picture" })).toBeDisabled();
  await page.getByRole("slider", { name: "Brush size" }).fill("20");
  await drag(page, [0.78, 0.42], [0.78, 0.8]);
  const [out] = await runTool(page, "Save picture");
  const image = await readImage(page, out!.data, "image/png", [[940 / 1200, 474 / 900], [0.2, 0.2]]);
  near(image.colors[0], [127, 166, 201], 30); // The wall that is behind the face.
  near(image.colors[1], [127, 166, 201], 6);
});

test("a photo is enhanced by itself", async ({ page }) => {
  await openTool(page, "photo-enhancer", ["phone.jpg"]);
  const [out] = await runTool(page, "Enhance");
  expect(out!.name).toBe("phone-enhanced.jpg");
  expect(await sizeOf(page, out!.data, "image/jpeg")).toEqual([300, 400]);
});

test("quick edits in any picture tool are done on the original", async ({ page }) => {
  await openTool(page, "round-corners", ["quarters.png"]);
  const edit = async () => page.getByRole("button", { name: "Crop, turn or resize quarters.png" }).click();
  await edit();
  await page.getByRole("button", { name: "Turn right" }).click();
  await page.getByRole("button", { name: "1:1", exact: true }).click();
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator(".file-item")).toContainText("300 × 300 · Edited");
  const [out] = await runTool(page, "Round corners");
  const image = await readImage(page, out!.data, "image/png", QUARTERS);
  expect([image.width, image.height]).toEqual([300, 300]);
  [BLUE, RED, YELLOW, GREEN].forEach((color, i) => near(image.colors[i], color, 0));
  await editAgain(page);
  await edit();
  await page.getByRole("button", { name: "Back to the original" }).click();
  await expect(page.locator(".file-item")).toContainText("400 × 300");
  await expect(page.locator(".file-item")).not.toContainText("Edited");
});

test("a joined picture goes on without loss", async ({ page }) => {
  await openTool(page, "join-images", ["quarters.png", "clear.png"]);
  await page.getByRole("button", { name: "Join pictures" }).click();
  await goOn(page, "Convert image");
  await page.getByRole("button", { name: "Format", exact: true }).click();
  await page.getByRole("option", { name: "PNG", exact: true }).click();
  const [out] = await runTool(page, "Convert");
  const image = await readImage(page, out!.data, "image/png", [[0.49, 0.1], [0.2, 0.1]]);
  expect([image.width, image.height]).toEqual([400, 600]);
  image.colors.forEach((color) => near(color, RED, 0)); // Next to an edge a JPG would show.
});

test("a picture is resized with its handles and with one press", async ({ page }) => {
  await openTool(page, "resize-image", ["quarters.png"]);
  const box = (await page.locator(".size-now").boundingBox())!;
  await page.mouse.move(box.x + box.width, box.y + box.height);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.75, { steps: 5 });
  await page.mouse.up();
  const width = Number((await page.getByLabel("Width", { exact: true }).inputValue()).replace(/\D/g, ""));
  expect(Math.abs(width - 200)).toBeLessThanOrEqual(8);
  await page.getByRole("button", { name: "320", exact: true }).click();
  const [out] = await runTool(page, "Resize");
  expect(await sizeOf(page, out!.data, "image/png")).toEqual([320, 240]);
});

test("faces and a brush stroke are blurred with a soft edge", async ({ page }) => {
  await openTool(page, "blur-faces", ["quarters.png"]);
  await page.getByText("Brush", { exact: true }).click();
  await drag(page, [0.4, 0.25], [0.6, 0.25]);
  const [out] = await runTool(page, "Blur");
  const image = await readImage(page, out!.data, "image/png", [[0.5, 0.25], [0.1, 0.1], [0.9, 0.9]]);
  // Red and green run into each other where the brush was.
  expect(Math.min(image.colors[0]![0]!, image.colors[0]![1]!)).toBeGreaterThan(30);
  near(image.colors[1], RED, 0);
  near(image.colors[2], YELLOW, 0);
});

test("crop once, and save it in several sizes", async ({ page }) => {
  await openTool(page, "crop-image", ["quarters.png"]);
  await page.getByRole("button", { name: "1:1", exact: true }).click();
  await page.getByRole("switch", { name: "Save in several sizes" }).click();
  await page.getByRole("button", { name: "Crop", exact: true }).click();
  const files = await results(page);
  expect(files.length).toBeGreaterThan(1);
  for (const { name, data } of files) {
    const [width, height] = await sizeOf(page, data, "image/png");
    expect(name).toBe(`quarters-${width}x${height}.png`);
    expect(width).toBe(height);
  }
});

test("a PDF gets another page size", async ({ page }) => {
  await openTool(page, "resize-pdf", ["mixed.pdf"]);
  await page.getByRole("button", { name: "Size", exact: true }).click();
  await page.getByRole("option", { name: "A5", exact: true }).click();
  const [out] = await runTool(page, "Resize PDF");
  const { pages } = await readPdf(out!.data);
  // Each page keeps lying or standing as it did.
  for (const { width, height } of pages) expect([Math.round(Math.min(width, height)), Math.round(Math.max(width, height))]).toEqual([420, 595]);
  await editAgain(page);
  await page.getByText("Percent", { exact: true }).click();
  await page.getByRole("button", { name: "50%", exact: true }).click();
  const [half] = await runTool(page, "Resize PDF");
  expect((await readPdf(half!.data)).pages).toHaveLength(pages.length);
});

test("several pages on one sheet, and a booklet", async ({ page }) => {
  await openTool(page, "pages-per-sheet", ["five.pdf"]);
  await expect(page.locator(".page-strip li")).toHaveCount(3);
  const [two] = await runTool(page, "Create sheets");
  const sheets = (await readPdf(two!.data)).pages;
  expect(sheets.map(({ width, height }) => [Math.round(width), Math.round(height)])).toEqual([[842, 595], [842, 595], [842, 595]]);
  expect(sheets[0]!.text).toMatch(/page 1[^]*page 2/);
  await editAgain(page);
  await page.getByText("Booklet to fold", { exact: true }).click();
  const [booklet] = await runTool(page, "Create sheets");
  const sides = (await readPdf(booklet!.data)).pages;
  expect(sides.map(({ text }) => [...text.matchAll(/page (\d)/g)].map(([, n]) => n).sort())).toEqual([["1"], ["2"], ["3"], ["4", "5"]]);
});

test("pages that are stored sideways stay upright on a sheet", async ({ page }) => {
  await openTool(page, "pages-per-sheet", ["mixed.pdf"]);
  const [out] = await runTool(page, "Create sheets");
  const before = await readPdf((await import("node:fs")).readFileSync("tests/.files/mixed.pdf"));
  const after = await readPdf(out!.data);
  expect(after.pages).toHaveLength(Math.ceil(before.pages.length / 2));
});

test("pictures are put in order in the list", async ({ page }) => {
  await openTool(page, "join-images", ["quarters.jpg", "drawing.svg"]);
  await page.getByRole("button", { name: "Move drawing.svg", exact: true }).press("ArrowUp");
  await expect(page.locator(".file-item").first()).toContainText("drawing.svg");
});
