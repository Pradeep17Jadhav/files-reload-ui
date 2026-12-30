import type { Page } from "@playwright/test";
import { expect, near, needsDrawing, openTool, readImage, readPdf, results, runTool, test, BLUE, GREEN, RED, editAgain } from "./helpers";
import { TOOLS } from "./tool-names";

const textOf = async (data: Uint8Array) => (await readPdf(data)).pages.map(({ text }) => text.match(/Content of page (\d+)/)?.[1] ?? "");
const choose = async (page: Page, label: string, option: string) => {
  await page.getByRole("button", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option }).click();
};

test("merge PDF joins PDFs and pictures in order", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "merge-pdf", ["five.pdf", "quarters.jpg", "mixed.pdf", "drawing.svg"]);
  const [out] = await runTool(page, "Merge into one PDF");
  expect(out!.name).toBe("merged.pdf");
  expect(await textOf(out!.data)).toEqual(["1", "2", "3", "4", "5", "", "1", "2", "3", "4", ""]);
  const pdf = await readPdf(out!.data);
  near(pdf.pixel(5, 0.25, 0.25), RED);
  near(pdf.pixel(5, 0.75, 0.25), GREEN);
  near(pdf.pixel(10, 0.75, 0.5), BLUE);
});

test("split PDF by ranges, by count and by page", async ({ page }) => {
  await openTool(page, "split-pdf", ["five.pdf"]);
  await page.getByRole("textbox", { name: "Pages" }).fill("1-2, 4-5");
  const ranges = await runTool(page, "Split PDF");
  expect(ranges.map(({ name }) => name)).toEqual(["five-pages-1-2.pdf", "five-pages-4-5.pdf"]);
  expect(await textOf(ranges[1]!.data)).toEqual(["4", "5"]);
  await editAgain(page);
  await page.getByText("Every few pages", { exact: true }).click();
  const pairs = await runTool(page, "Split PDF");
  expect(await Promise.all(pairs.map(({ data }) => textOf(data)))).toEqual([["1", "2"], ["3", "4"], ["5"]]);
  await editAgain(page);
  await page.getByText("One file per page", { exact: true }).click();
  expect(await runTool(page, "Split PDF")).toHaveLength(5);
});

test("remove pages leaves nothing of them in the file", async ({ page }) => {
  await openTool(page, "remove-pages", ["five.pdf"]);
  await page.getByRole("button", { name: "Page 2" }).click();
  await page.getByRole("button", { name: "Page 4" }).click({ modifiers: ["Shift"] });
  await expect(page.getByRole("textbox", { name: "Pages" })).toHaveValue("2-4");
  const [out] = await runTool(page, "Remove pages");
  expect(await textOf(out!.data)).toEqual(["1", "5"]);
});

test("extract pages, together and apart", async ({ page }) => {
  await openTool(page, "extract-pages", ["mixed.pdf"]);
  await page.getByRole("textbox", { name: "Pages" }).fill("2, 4");
  const [out] = await runTool(page, "Extract pages");
  expect(await textOf(out!.data)).toEqual(["2", "4"]);
  const { pages } = await readPdf(out!.data);
  expect(pages.map(({ width, height }) => [width, height])).toEqual([[595, 842], [842, 595]]); // Turned as before.
  await editAgain(page);
  await page.getByText("Save each page as its own file", { exact: true }).click();
  expect(await runTool(page, "Extract pages")).toHaveLength(2);
});

test("rearrange PDF reorders, turns, deletes and adds pages", async ({ page }) => {
  await openTool(page, "rearrange-pdf", ["five.pdf"]);
  await page.getByRole("button", { name: "Move later: Page 1" }).click();
  await page.getByRole("button", { name: "Page 3", exact: true }).click();
  await page.getByRole("button", { name: "Turn right" }).click();
  await page.getByRole("button", { name: "Add blank page" }).click();
  await page.getByRole("button", { name: "Page 3", exact: true }).click();
  await page.getByRole("button", { name: "Page 5", exact: true }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const [out] = await runTool(page, "Save PDF");
  const { pages } = await readPdf(out!.data);
  expect(await textOf(out!.data)).toEqual(["2", "1", "3", "", "4"]);
  expect(pages[2]!.width).toBeGreaterThan(pages[2]!.height);
  expect(pages[1]!.width).toBeLessThan(pages[1]!.height);
});

test("rotate PDF turns some pages", async ({ page }) => {
  await openTool(page, "rotate-pdf", ["five.pdf"]);
  await page.getByText("Chosen pages", { exact: true }).click();
  await page.getByRole("textbox", { name: "Chosen pages" }).fill("2-3");
  const [out] = await runTool(page, "Rotate PDF");
  const { pages } = await readPdf(out!.data);
  expect(pages.map(({ width, height }) => width > height)).toEqual([false, true, true, false, false]);
});

test("images to PDF keeps a JPG byte for byte and the right way up", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "images-to-pdf", ["quarters.jpg", "phone.jpg", "clear.png", "quarters.webp"]);
  const [out] = await runTool(page, "Create PDF");
  const pdf = await readPdf(out!.data);
  expect(pdf.pages.map(({ width, height }) => width > height)).toEqual([true, false, true, true]);
  near(pdf.pixel(0, 0.25, 0.25), RED);
  // Turned a quarter to the right: the bottom left corner, which is blue, is at the top left now.
  near(pdf.pixel(1, 0.25, 0.25), BLUE);
  near(pdf.pixel(1, 0.75, 0.25), RED);
  near(pdf.pixel(2, 0.5, 0.5), [255, 255, 255]);
  const { readFileSync } = await import("node:fs");
  const jpg = readFileSync("tests/.files/quarters.jpg");
  expect(out!.data.includes(jpg)).toBe(true);
});

test("PDF to images", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "pdf-to-images", ["mixed.pdf"]);
  const files = await runTool(page, "Convert to images");
  expect(files.map(({ name }) => name)).toEqual([1, 2, 3, 4].map((n) => `mixed-page-${n}.jpg`));
  const image = await readImage(page, files[3]!.data, "image/jpeg");
  expect([image.width, image.height]).toEqual([1754, 1240]); // 842 by 595 points at 150 DPI.
  await editAgain(page);
  await choose(page, "Format", "PNG");
  expect((await runTool(page, "Convert to images"))[0]!.data.subarray(1, 4).toString()).toBe("PNG");
});

test("page numbers sit upright at the bottom, on turned pages too", async ({ page }) => {
  await openTool(page, "page-numbers", ["mixed.pdf"]);
  await choose(page, "Style", "Page 1 of 10");
  const [out] = await runTool(page, "Add page numbers");
  const pdf = await readPdf(out!.data);
  expect(pdf.pages.map(({ text }) => /Page \d of 4/.exec(text)?.[0])).toEqual(["Page 1 of 4", "Page 2 of 4", "Page 3 of 4", "Page 4 of 4"]);
});

test("watermark PDF with text, also in Hindi", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "watermark-pdf", ["mixed.pdf"]);
  await page.getByRole("textbox", { name: "Text to show" }).fill("CONFIDENTIAL");
  const [out] = await runTool(page, "Add watermark");
  expect((await readPdf(out!.data)).pages.every(({ text }) => text.includes("CONFIDENTIAL"))).toBe(true);
  await editAgain(page);
  await page.getByRole("textbox", { name: "Text to show" }).fill("गोपनीय");
  const [hindi] = await runTool(page, "Add watermark");
  expect(hindi!.data.length).toBeGreaterThan(out!.data.length + 2000); // Drawn as a picture.
});

test("crop PDF shows only the area", async ({ page }) => {
  await openTool(page, "crop-pdf", ["mixed.pdf"]);
  for (const [side, value] of [["Left", "50"], ["Top", "0"], ["Right", "0"], ["Bottom", "50"]] as const) {
    await page.getByRole("spinbutton", { name: side }).or(page.getByRole("textbox", { name: side })).first().fill(value);
    await page.keyboard.press("Tab");
  }
  const [out] = await runTool(page, "Crop PDF");
  const { pages } = await readPdf(out!.data);
  expect(pages.map(({ width, height }) => [Math.round(width * 2), Math.round(height * 2)])).toEqual([[595, 842], [595, 842], [300, 300], [842, 595]]);
});

test("protect and unlock PDF", async ({ page }) => {
  await openTool(page, "protect-pdf", ["five.pdf"]);
  await page.getByLabel("Password", { exact: true }).fill("sécret 123");
  await page.getByLabel("Repeat the password", { exact: true }).fill("sécret 123");
  const [locked] = await runTool(page, "Protect PDF");
  await expect(readPdf(locked!.data)).rejects.toThrow("error 4");
  expect((await readPdf(locked!.data, "sécret 123")).pages).toHaveLength(5);
  expect(locked!.data.toString("latin1")).toContain("/AESV3");

  await openTool(page, "unlock-pdf", ["locked.pdf"]);
  await page.getByLabel("Password of the file", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Unlock PDF" }).click();
  await expect(page.getByText("That password does not open this PDF.")).toBeVisible();
  await page.getByLabel("Password of the file", { exact: true }).fill("open sésame");
  const [open] = await runTool(page, "Unlock PDF");
  expect((await readPdf(open!.data)).pages).toHaveLength(5);
});

test("compress PDF shrinks pictures and keeps text", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "compress-pdf", ["photos.pdf"]);
  const { statSync } = await import("node:fs");
  const before = statSync("tests/.files/photos.pdf").size;
  const [out] = await runTool(page, "Compress PDF");
  expect(out!.data.length).toBeLessThan(before * 0.6);
  expect(await textOf(out!.data)).toEqual(["1", "2", "3"]);
  await editAgain(page);
  await page.getByText("To a file size", { exact: true }).click();
  await choose(page, "Unit", "KB");
  await page.getByLabel("Largest size").fill("300");
  await page.keyboard.press("Tab");
  const [small] = await runTool(page, "Compress PDF");
  expect(small!.data.length).toBeLessThanOrEqual(300_000);
  expect(await textOf(small!.data)).toEqual(["1", "2", "3"]);
});

test("a result goes on to the next tool", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "images-to-pdf", ["quarters.jpg"]);
  await page.getByRole("button", { name: "Create PDF" }).click();
  await page.getByRole("button", { name: "Continue with another tool" }).click();
  await page.getByRole("menuitem", { name: "Add page numbers" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Add page numbers");
  await page.getByRole("button", { name: "Add page numbers", exact: true }).click();
  expect((await results(page))[0]!.name).toBe("quarters-numbered.pdf");
});

test("every tool page opens with its own title", async ({ page }) => {
  for (const { id, name } of TOOLS) {
    // Leaving while code still loads is an error of its own in WebKit.
    await page.goto(`/${id}/`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page).toHaveTitle(new RegExp(`^${name}`));
  }
});

const setWidth = async (page: Page, value: string) => {
  await page.getByLabel("Page width").fill(value);
  await page.keyboard.press("Tab");
};

test("merge shows the result before the download, and a page can get another size", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "merge-pdf", ["five.pdf", "big.jpg", "mixed.pdf"]);
  await expect(page.locator(".page-strip li")).toHaveCount(10);
  await expect(page.locator(".preview-box img")).toBeVisible();
  await page.locator(".page-strip").getByRole("button", { name: "Page 6" }).click();
  await expect(page.getByText("Page size of big.jpg")).toBeVisible();
  await expect(page.locator(".viewer figcaption")).toContainText("297 × 210 mm"); // Not two metres wide.
  await setWidth(page, "150");
  await expect(page.locator(".viewer figcaption")).toContainText("150 × 106 mm");
  await page.locator(".page-strip").getByRole("button", { name: "Page 8" }).click();
  await expect(page.getByText("Page size of mixed.pdf, Page 2")).toBeVisible();
  await setWidth(page, "105");
  await expect(page.locator(".viewer figcaption")).toContainText(/105 × 14[89] mm/);
  const [out] = await runTool(page, "Merge into one PDF");
  await expect(page.locator(".results")).toBeVisible();
  await expect(page.locator(".page-strip li")).toHaveCount(10);
  const pdf = await readPdf(out!.data);
  const mm = (points: number) => Math.round((points / 72) * 25.4);
  expect([mm(pdf.pages[5]!.width), mm(pdf.pages[5]!.height)]).toEqual([150, 106]);
  near(pdf.pixel(5, 0.25, 0.25), RED);
  near(pdf.pixel(5, 0.75, 0.25), GREEN);
  expect(mm(pdf.pages[7]!.width)).toBe(105);
  // The page is stored sideways. What is on it keeps its place.
  const before = await readPdf((await import("node:fs")).readFileSync("tests/.files/mixed.pdf"));
  for (const [x, y] of [[0.15, 0.1], [0.5, 0.5], [0.85, 0.1], [0.15, 0.9]] as const) near(pdf.pixel(7, x, y), before.pixel(1, x, y));
  expect(pdf.pages[7]!.text).toContain("Content of page 2");
  expect(mm(pdf.pages[0]!.width)).toBe(210);
});

test("images to PDF and rearrange PDF can change page sizes too", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "images-to-pdf", ["quarters.jpg", "quarters.png"]);
  await expect(page.locator(".page-strip li")).toHaveCount(2);
  await setWidth(page, "100");
  await page.getByRole("button", { name: "Use for all pages" }).click();
  const [images] = await runTool(page, "Create PDF");
  expect((await readPdf(images!.data)).pages.map(({ width }) => Math.round(width))).toEqual([283, 283]);

  await openTool(page, "rearrange-pdf", ["five.pdf"]);
  await page.getByRole("button", { name: "Page 3", exact: true }).click();
  await page.getByRole("button", { name: "Turn right" }).click();
  await setWidth(page, "148");
  const [out] = await runTool(page, "Save PDF");
  const { pages } = await readPdf(out!.data);
  expect(pages.map(({ width, height }) => [Math.round(width), Math.round(height)])[2]).toEqual([420, 296]);
  expect(pages[1]!.width).toBeCloseTo(595, 0);
  expect(await textOf(out!.data)).toEqual(["1", "2", "3", "4", "5"]);
});
