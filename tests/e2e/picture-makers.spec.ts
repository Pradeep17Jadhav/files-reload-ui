import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { BLUE, choose, drag, editAgain, expect, GREEN, near, needsDrawing, openTool, readImage, RED, runTool, test, YELLOW } from "./helpers";

test.beforeEach(({ page }) => needsDrawing(page));

test("a meme gets its text where the box is", async ({ page }) => {
  await openTool(page, "meme-generator", ["quarters.jpg"]);
  await expect(page.getByRole("button", { name: "Create meme" })).toBeDisabled();
  await page.getByLabel("Text 1").fill("hello there");
  const [file] = await runTool(page, "Create meme");
  expect(file!.name).toBe("quarters-meme.jpg");
  const white = await page.evaluate(async (base64) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))]));
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [bitmap.width, bitmap.height];
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const count = (y: number) => {
      const { data } = ctx.getImageData(0, y, canvas.width, canvas.height / 3);
      let found = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i]! > 230 && data[i + 1]! > 230 && data[i + 2]! > 230) found++;
      return found;
    };
    return [count(0), count((canvas.height * 2) / 3)];
  }, file!.data.toString("base64"));
  expect(white[0]).toBeGreaterThan(500);
  expect(white[1]).toBe(0);
});

test("the background goes away, and a brush brings parts back", async ({ page }) => {
  test.slow();
  await openTool(page, "remove-background", ["face.png"]);
  await expect(page.getByRole("button", { name: "Save picture" })).toBeEnabled({ timeout: 40_000 });
  const [file] = await runTool(page, "Save picture");
  expect(file!.name).toBe("face-cutout.png");
  // The face, two corners, and a place at the left.
  const places: [number, number][] = [[0.78, 0.52], [0.02, 0.02], [0.98, 0.02], [0.2, 0.5]];
  const alpha = async (data: Buffer) => (await readImage(page, data, "image/png", places)).colors.map((color) => color[3]!);
  const [face, left, right, side] = await alpha(file!.data);
  expect(face).toBeGreaterThan(240);
  for (const value of [left, right, side]) expect(value).toBeLessThan(15);

  await editAgain(page);
  await page.getByRole("radio", { name: "Bring back" }).or(page.getByRole("button", { name: "Bring back" })).first().click();
  await drag(page, [0.1, 0.5], [0.3, 0.5]);
  const [painted] = await runTool(page, "Save picture");
  expect((await alpha(painted!.data))[3]).toBeGreaterThan(240);

  // Without a pointer: the brush starts in the middle.
  await editAgain(page);
  await page.getByRole("button", { name: "Undo all" }).click();
  await page.getByRole("application").focus();
  for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Space");
  const [keyed] = await runTool(page, "Save picture");
  expect((await alpha(keyed!.data))[3]).toBeGreaterThan(240);
});

test("a picture becomes shapes of the same size and colors", async ({ page }) => {
  await openTool(page, "image-to-svg", ["quarters.png"]);
  const [file] = await runTool(page, "Convert to SVG");
  expect(file!.name).toBe("quarters.svg");
  const svg = file!.data.toString();
  expect(svg).toMatch(/^<svg width="400" height="300"/);
  expect(svg).toContain("<path");
  const colors = await page.evaluate(async (text) => {
    const image = new Image();
    image.src = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [image.naturalWidth, image.naturalHeight];
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return [[100, 75], [300, 75], [100, 225], [300, 225]].map(([x, y]) => [...ctx.getImageData(x!, y!, 1, 1).data]);
  }, svg);
  [RED, GREEN, BLUE, YELLOW].forEach((color, i) => near(colors[i], color));
});

test("Photoshop and camera RAW files are opened", async ({ page }) => {
  await openTool(page, "convert-image", ["layers.psd"]);
  await choose(page, "Format", "PNG");
  const [psd] = await runTool(page, "Convert");
  const flat = await readImage(page, psd!.data, "image/png", [[0.2, 0.5], [0.8, 0.5]]);
  expect([flat.width, flat.height]).toEqual([40, 30]);
  near(flat.colors[0], RED, 5);
  near(flat.colors[1], BLUE, 5);

  await openTool(page, "convert-image", ["camera.nef"]);
  await choose(page, "Format", "PNG");
  const [raw] = await runTool(page, "Convert");
  // The large picture, turned the way the RAW file says.
  const photo = await readImage(page, raw!.data, "image/png", [[0.75, 0.25]]);
  expect([photo.width, photo.height]).toEqual([300, 400]);
  near(photo.colors[0], RED);

  await openTool(page, "convert-image", ["no-preview.dng"]);
  await expect(page.locator(".file-item")).toContainText("There is no picture inside this RAW file");
});

test("the photo editor changes colors and writes text in one go", async ({ page }) => {
  await openTool(page, "photo-editor", ["quarters.jpg"]);
  await choose(page, "Filter", /^Black and white/);
  await page.getByRole("radio", { name: "Text", exact: true }).or(page.getByRole("button", { name: "Text", exact: true })).first().click();
  await page.getByRole("button", { name: "Add text" }).click();
  await page.getByLabel("Text 1").fill("Hello");
  const [file] = await runTool(page, "Save picture");
  expect(file!.name).toBe("quarters-edited.jpg");
  const { width, height, colors } = await readImage(page, file!.data, "image/jpeg", [[0.1, 0.1], [0.9, 0.9]]);
  expect([width, height]).toEqual([400, 300]);
  for (const [r, g, b] of colors) near([r!, b!], [g!, g!], 6);
});

test("a favicon comes with every size and the lines for the page", async ({ page }) => {
  await openTool(page, "favicon-generator", ["drawing.svg"]);
  await page.getByRole("button", { name: "Create icons" }).click();
  // All in one, since browsers stop after ten downloads in a row.
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download all as ZIP" }).click()]);
  const named = new Map(Object.entries(unzipSync(new Uint8Array(readFileSync((await download.path())!)))).map(([name, data]) => [name, Buffer.from(data)]));
  expect([...named.keys()].sort()).toEqual(["add-to-your-site.html", "apple-touch-icon.png", "favicon-16x16.png", "favicon-32x32.png", "favicon-48x48.png", "favicon-96x96.png", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "site.webmanifest"]);
  expect(named.get("favicon.ico")!.readUInt16LE(4)).toBe(3);
  const apple = await readImage(page, named.get("apple-touch-icon.png")!, "image/png", [[0.5, 0], [0.2, 0.5]]);
  expect([apple.width, apple.height]).toEqual([180, 180]);
  near(apple.colors[0], [255, 255, 255, 255], 2); // The room above a wide picture is filled.
  near(apple.colors[1], [255, 0, 0, 255], 5);
  const large = await readImage(page, named.get("icon-512.png")!, "image/png", [[0.5, 0]]);
  expect(large.colors[0]![3]).toBe(0);
  const icons = (JSON.parse(named.get("site.webmanifest")!.toString()) as { icons: { src: string }[] }).icons;
  for (const { src } of icons) expect(named.has(src.slice(1))).toBe(true);
});
