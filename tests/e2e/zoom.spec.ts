import type { Page } from "@playwright/test";
import { BLUE, drag, editAgain, expect, GREEN, near, needsDrawing, openTool, readImage, RED, runTool, test, YELLOW } from "./helpers";

const view = (page: Page) => page.locator(".zoom-box").first();
const middle = async (page: Page) => {
  const { x, y, width, height } = (await view(page).boundingBox())!;
  return [x + width / 2, y + height / 2] as const;
};
/** A wheel with Ctrl, which is also what two fingers on a touchpad send. */
async function pinch(page: Page, notches: number): Promise<void> {
  await page.mouse.move(...(await middle(page)));
  await page.keyboard.down("Control");
  for (let i = 0; i < Math.abs(notches); i++) await page.mouse.wheel(0, notches > 0 ? -100 : 100);
  await page.keyboard.up("Control");
}
const level = (page: Page) => page.getByRole("button", { name: /^Zoom level/ });
const percent = async (page: Page) => parseInt((await level(page).textContent())!, 10);
const value = async (page: Page, label: string) => Number((await page.getByLabel(label, { exact: true }).inputValue()).replace(/\D/g, ""));
async function setLevel(page: Page, name: string): Promise<void> {
  await level(page).click();
  await page.getByRole("menuitemradio", { name, exact: true }).click();
}

test("a PDF page is zoomed with buttons, a list, the wheel and the keys", async ({ page }) => {
  await openTool(page, "compress-pdf", ["five.pdf"]);
  const sheet = view(page).locator(".sheet");
  await expect(sheet.locator("img")).toBeVisible();
  const fit = await percent(page);
  await setLevel(page, "200%");
  await expect(level(page)).toHaveText("200%");
  // A4 is 794 pixels wide on a screen.
  expect(Math.abs((await sheet.boundingBox())!.width - 1587)).toBeLessThan(3);
  // The page is drawn again, sharper.
  await expect.poll(() => sheet.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(1500);
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await expect(level(page)).toHaveText("300%");
  await page.getByRole("button", { name: "Zoom out", exact: true }).click();
  await expect(level(page)).toHaveText("200%");

  const before = await view(page).evaluate(({ scrollTop }) => scrollTop);
  const [x, y] = await middle(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 80, { steps: 4 });
  await page.mouse.up();
  expect(await view(page).evaluate(({ scrollTop }) => scrollTop) - before).toBeCloseTo(80, -1);

  // Only the view is zoomed, and not the whole site.
  const site = () => page.evaluate(() => [devicePixelRatio, innerWidth, visualViewport!.scale]);
  const usual = await site();
  await pinch(page, 2);
  await expect.poll(() => percent(page)).toBeGreaterThan(210);
  expect(await site()).toEqual(usual);
  await view(page).focus();
  await page.keyboard.press("0");
  await expect.poll(() => percent(page)).toBe(fit);
  await page.keyboard.press("+");
  await expect.poll(() => percent(page)).toBeGreaterThan(fit);
});

test("what is under the pointer stays there", async ({ page }) => {
  await openTool(page, "compress-pdf", ["five.pdf"]);
  await setLevel(page, "100%, real size");
  await expect(level(page)).toHaveText("100%");
  const sheet = view(page).locator(".sheet");
  const at = (await view(page).boundingBox())!;
  const [x, y] = [at.x + at.width * 0.7, at.y + at.height * 0.3];
  const part = async () => { const box = (await sheet.boundingBox())!; return [(x - box.x) / box.width, (y - box.y) / box.height] as const; };
  const before = await part();
  await page.mouse.move(x, y);
  await page.keyboard.down("Control");
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await expect.poll(() => percent(page)).toBeGreaterThan(150);
  const after = await part();
  expect(after[0]).toBeCloseTo(before[0], 2);
  expect(after[1]).toBeCloseTo(before[1], 2);
});

test("two fingers zoom a page on a phone", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test use two fingers.");
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await openTool(page, "redact-pdf", ["five.pdf"]);
  await view(page).scrollIntoViewIfNeeded();
  const fit = await percent(page);
  const [x, y] = await middle(page);
  const touch = await context.newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", ...xs: number[]) =>
    touch.send("Input.dispatchTouchEvent", { type, touchPoints: xs.map((each, id) => ({ x: each, y, id })) });
  // The first finger lands a moment earlier, which must not draw a box.
  await send("touchStart", x - 30);
  await send("touchStart", x - 30, x + 30);
  for (let i = 1; i <= 6; i++) await send("touchMove", x - 30 - i * 10, x + 30 + i * 10);
  await send("touchEnd");
  await expect.poll(() => percent(page)).toBeGreaterThan(fit * 2);
  await expect(page.locator(".box")).toHaveCount(0);
  await context.close();
});

test("both sides of a comparison are zoomed and scrolled together", async ({ page }) => {
  await openTool(page, "compare-pdf", ["older.pdf", "newer.pdf"]);
  const sheets = page.locator(".two-pages .sheet");
  await expect(sheets).toHaveCount(2);
  await setLevel(page, "200%");
  await expect(level(page)).toHaveText("200%");
  const [a, b] = [(await sheets.nth(0).boundingBox())!, (await sheets.nth(1).boundingBox())!];
  expect(b.width).toBeCloseTo(a.width, 0);
  await page.mouse.move(...(await middle(page)));
  await page.mouse.wheel(0, 150);
  const tops = () => page.locator(".two-pages .zoom-box").evaluateAll((boxes) => boxes.map(({ scrollTop }) => Math.round(scrollTop)));
  await expect.poll(async () => { const [left, right] = await tops(); return left === right; }).toBe(true);
});

test.describe("pictures", () => {
  test.beforeEach(({ page }) => needsDrawing(page));

  test("the crop area gets smaller and larger, and keeps its shape", async ({ page }) => {
    await openTool(page, "crop-image", ["quarters.png"]);
    await page.getByRole("button", { name: "1:1", exact: true }).click();
    const start = await value(page, "Width");
    await pinch(page, -3);
    await expect.poll(() => value(page, "Width")).toBeLessThan(start * 0.7);
    expect(Math.abs((await value(page, "Width")) - (await value(page, "Height")))).toBeLessThanOrEqual(1);
    await pinch(page, 12);
    await expect.poll(() => value(page, "Width")).toBe(300);
  });

  test("a picture to resize begins with its own size, and is shown in it", async ({ page }) => {
    // What an older version of this page remembered.
    await page.evaluate(() => { localStorage.setItem("fr-resize-image", JSON.stringify({ width: 4283, height: 4283, enlarge: true })); });
    await openTool(page, "resize-image", ["quarters.png"]);
    await expect(page.locator(".size-label")).toHaveText("400 × 300 pixels");
    await expect(page.getByRole("button", { name: "Resize", exact: true })).toBeDisabled();
    expect((await page.locator(".size-now").boundingBox())!.width).toBeCloseTo(400, 0);
    await pinch(page, 2);
    await expect.poll(async () => Math.round(((await value(page, "Width")) / (await value(page, "Height"))) * 100)).toBe(133);
    await expect.poll(() => value(page, "Width")).toBeGreaterThan(500);

    // The next picture does not get the size of the one before.
    await page.getByRole("button", { name: /^Remove/ }).first().click();
    await page.locator('input[type="file"]').first().setInputFiles("tests/.files/phone.jpg");
    await expect(page.locator(".size-label")).toHaveText("300 × 400 pixels");
    await pinch(page, -4);
    await expect.poll(() => value(page, "Width")).toBeLessThan(250);
    const [width, height] = [await value(page, "Width"), await value(page, "Height")];
    const [out] = await runTool(page, "Resize");
    const image = await readImage(page, out!.data, "image/jpeg");
    expect([image.width, image.height]).toEqual([width, height]);
  });

  test("a large picture fits the window, and can be shown in its real size", async ({ page }) => {
    await openTool(page, "resize-image", ["big.jpg"]);
    expect(await percent(page)).toBeLessThan(100);
    const place = (await view(page).boundingBox())!;
    expect((await page.locator(".size-now").boundingBox())!.width).toBeLessThan(place.width);
    await setLevel(page, "100%, real size");
    await expect.poll(async () => Math.round((await page.locator(".size-now").boundingBox())!.width)).toBe(8000);
  });

  test("a line is painted in the right place while zoomed in", async ({ page }) => {
    await openTool(page, "erase-objects", ["quarters.png"]);
    await setLevel(page, "300%");
    await expect(level(page)).toHaveText("300%");
    const [x, y] = await middle(page);
    await page.mouse.move(x - 40, y - 60);
    await page.mouse.down();
    await page.mouse.move(x + 40, y - 60, { steps: 4 });
    await page.mouse.up();
    await expect(page.getByRole("button", { name: "Save picture", exact: true })).toBeEnabled();
  });

  test("a wheel zooms the picture in a collage under it", async ({ page }) => {
    await openTool(page, "collage-maker", ["quarters.png", "phone.jpg"]);
    const box = (await page.locator("[data-cell]").first().boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.down("Control");
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100);
    await page.keyboard.up("Control");
    await page.locator("[data-cell]").first().click();
    await expect.poll(async () => Number(await page.getByRole("slider", { name: /^Zoom/ }).inputValue())).toBeGreaterThan(140);
  });

  test("a picture is zoomed and moved in its square", async ({ page }) => {
    await openTool(page, "square-image", ["quarters.png"]);
    const corners: [number, number][] = [[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]];
    await page.getByRole("button", { name: "Fill the shape", exact: true }).click();
    const [filled] = await runTool(page, "Make square");
    const middle1 = await readImage(page, filled!.data, "image/png", corners);
    expect([middle1.width, middle1.height]).toEqual([400, 400]);
    [RED, GREEN, BLUE, YELLOW].forEach((color, i) => near(middle1.colors[i], color, 0));

    await editAgain(page);
    await pinch(page, 6);
    await expect.poll(async () => Number(await page.getByRole("slider", { name: "Zoom of the picture" }).inputValue())).toBeGreaterThan(220);
    // Dragged to the left and up, so that only the last quarter is seen.
    await drag(page, [0.9, 0.9], [0.1, 0.1]);
    const [part] = await runTool(page, "Make square");
    const last = await readImage(page, part!.data, "image/png", corners);
    expect([last.width, last.height]).toEqual([400, 400]);
    last.colors.forEach((color) => near(color, YELLOW, 0));

    await editAgain(page);
    await page.getByRole("button", { name: "Whole picture", exact: true }).click();
    await expect(page.locator(".quick-size").first()).toHaveText("400 × 400 pixels");
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    await expect(page.getByRole("slider", { name: "Zoom of the picture" })).toHaveValue("125");
  });

  test("the size of a square stays, or follows the zoom when asked", async ({ page }) => {
    await openTool(page, "square-image", ["quarters.png"]);
    const size = page.locator(".quick-size").first();
    await page.getByRole("slider", { name: "Zoom of the picture" }).fill("200");
    await expect(size).toHaveText("400 × 400 pixels");
    await page.getByRole("button", { name: /^Output size/ }).click();
    await page.getByRole("option", { name: "Smaller when zoomed in" }).click();
    await expect(size).toHaveText("200 × 200 pixels");
  });

  test("a square gets room only where it needs it, whatever was chosen before", async ({ page }) => {
    await page.evaluate(() => { localStorage.setItem("fr-square-image", JSON.stringify({ shape: "9:16", margin: 10, radius: 20, fill: "blur" })); });
    const room = async () => {
      const [frame, picture] = [(await page.locator(".crop-box").boundingBox())!, (await page.locator(".placed").boundingBox())!];
      return { top: picture.y - frame.y > 1, side: picture.x - frame.x > 1 };
    };
    await openTool(page, "square-image", ["phone.jpg"]);
    await expect.poll(room).toEqual({ top: false, side: true });
    await page.getByRole("slider", { name: "Border" }).fill("10");
    await expect.poll(room).toEqual({ top: true, side: true });
    // The next picture starts without it.
    await page.getByRole("button", { name: /^Remove/ }).first().click();
    await page.locator('input[type="file"]').first().setInputFiles("tests/.files/quarters.png");
    await expect.poll(room).toEqual({ top: true, side: false });
  });

  test("a picture in a square begins at 100%, and can be made smaller", async ({ page }) => {
    await page.evaluate(() => { localStorage.setItem("fr-square-image", JSON.stringify({ fit: "fill" })); });
    await openTool(page, "square-image", ["quarters.png"]);
    const zoom = page.getByRole("slider", { name: "Zoom of the picture" });
    await expect(zoom).toHaveValue("100");
    await page.getByText("Nothing", { exact: true }).click();
    await zoom.fill("50");
    const [out] = await runTool(page, "Make square");
    // The picture is 200 by 150 in the middle, and all around it is clear.
    const image = await readImage(page, out!.data, "image/png", [[0.3, 0.35], [0.7, 0.65], [0.2, 0.5], [0.5, 0.25]]);
    expect([image.width, image.height]).toEqual([400, 400]);
    near(image.colors[0], RED, 0);
    near(image.colors[1], YELLOW, 0);
    expect([image.colors[2]![3], image.colors[3]![3]]).toEqual([0, 0]);
  });
});
