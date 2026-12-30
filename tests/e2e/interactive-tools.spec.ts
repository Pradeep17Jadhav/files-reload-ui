import { decompressSync } from "fflate";
import { PDFDict, PDFDocument, PDFName, PDFRawStream } from "@cantoo/pdf-lib";
import { readGif, drawFrames } from "../../src/engines/image/gif";
import { BLUE, choose, drag, dragTo, editAgain, expect, GREEN, near, needsDrawing, openTool, readImage, readPdf, RED, runTool, test, work } from "./helpers";

const textOf = async (data: Uint8Array) => (await readPdf(data)).pages.map(({ text }) => text.match(/Content of page (\d+)/)?.[1] ?? "");
test("rearrange: pages are dragged anywhere, alone and together", async ({ page }) => {
  await openTool(page, "rearrange-pdf", ["five.pdf"]);
  const items = page.locator(".page-grid > li");
  await dragTo(page, items.nth(4), items.nth(0), "before");
  await expect(items.first()).toContainText("Page 5");
  await expect(page.getByText("0 of 5 pages selected")).toBeVisible(); // Dragging is not clicking.
  await page.getByRole("button", { name: "Page 1", exact: true }).click();
  await page.getByRole("button", { name: "Page 3", exact: true }).click();
  await dragTo(page, items.nth(1), items.nth(4), "after");
  const [out] = await runTool(page, "Save PDF");
  expect(await textOf(out!.data)).toEqual(["5", "2", "4", "1", "3"]);
});

test("rearrange: Escape lets go, and Shift with the arrow keys moves too", async ({ page }) => {
  await openTool(page, "rearrange-pdf", ["five.pdf"]);
  const items = page.locator(".page-grid > li");
  const box = (await items.nth(0).boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y + 60, { steps: 5 });
  await expect(page.locator(".drag-ghost")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".drag-ghost")).toHaveCount(0);
  await page.mouse.up();
  await expect(items.first()).toContainText("Page 1");
  await page.getByRole("button", { name: "Page 1", exact: true }).focus();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(items.nth(2)).toContainText("Page 1");
});

test("a finger scrolls, and grabs a page when it rests", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Only Chromium can play a finger here.");
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 780 }, baseURL: baseURL! });
  const page = await context.newPage();
  await openTool(page, "rearrange-pdf", ["five.pdf"]);
  const items = page.locator(".page-grid > li");
  await items.nth(0).scrollIntoViewIfNeeded();
  const client = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number }[]) => client.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const [a, b] = [(await items.nth(0).boundingBox())!, (await items.nth(1).boundingBox())!];
  const start = { x: a.x + 40, y: a.y + 40 };
  await touch("touchStart", [start]);
  await page.waitForTimeout(400);
  await expect(page.locator(".drag-ghost")).toBeVisible();
  for (let i = 1; i <= 6; i++) await touch("touchMove", [{ x: start.x + ((b.x + b.width * 0.8 - start.x) * i) / 6, y: start.y }]);
  await page.waitForTimeout(60);
  await touch("touchEnd", []);
  await expect(items.first()).toContainText("Page 2");
  await expect(items.nth(1)).toContainText("Page 1");
  const top = await page.evaluate(() => scrollY);
  await touch("touchStart", [{ x: 200, y: 500 }]);
  for (let i = 1; i <= 6; i++) await touch("touchMove", [{ x: 200, y: 500 - i * 30 }]);
  await touch("touchEnd", []);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top);
  await expect(items.first()).toContainText("Page 2");
  await context.close();
});

test("merge: a page goes in between the pages of another file", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "merge-pdf", ["five.pdf", "quarters.jpg"]);
  const strip = page.locator(".page-strip > li");
  await expect(strip).toHaveCount(6);
  await strip.nth(5).scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await dragTo(page, strip.nth(5), strip.nth(3), "before");
  await expect(page.getByRole("button", { name: "Back to the order of the files" })).toBeVisible();
  const [out] = await runTool(page, "Merge into one PDF");
  expect(await textOf(out!.data)).toEqual(["1", "2", "3", "", "4", "5"]);
  near((await readPdf(out!.data)).pixel(3, 0.25, 0.4), RED);
  await editAgain(page);
  await page.getByRole("button", { name: "Back to the order of the files" }).click();
  await strip.nth(0).getByRole("button").click();
  await page.getByRole("button", { name: "Move later" }).click();
  const [again] = await runTool(page, "Merge into one PDF");
  expect(await textOf(again!.data)).toEqual(["2", "1", "3", "4", "5", ""]);
});

test("extract and remove pages keep the order that pages were dragged into", async ({ page }) => {
  await openTool(page, "extract-pages", ["five.pdf"]);
  const items = page.locator(".page-grid > li");
  await dragTo(page, items.nth(3), items.nth(0), "before");
  await page.getByRole("textbox", { name: "Pages" }).fill("1, 4-5");
  const [out] = await runTool(page, "Extract pages");
  expect(await textOf(out!.data)).toEqual(["4", "1", "5"]);
  await openTool(page, "remove-pages", ["five.pdf"]);
  await dragTo(page, items.nth(0), items.nth(2), "after");
  await page.getByRole("button", { name: "Page 4", exact: true }).click();
  const [rest] = await runTool(page, "Remove pages");
  expect(await textOf(rest!.data)).toEqual(["2", "3", "1", "5"]);
});

test("images to PDF: dragging a page moves its picture", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "images-to-pdf", ["quarters.jpg", "drawing.svg"]);
  const strip = page.locator(".page-strip > li");
  await expect(strip).toHaveCount(2);
  await dragTo(page, strip.nth(1), strip.nth(0), "before");
  await expect(page.locator(".file-name").first()).toHaveText("drawing.svg");
  const [out] = await runTool(page, "Create PDF");
  const pdf = await readPdf(out!.data);
  near(pdf.pixel(0, 0.75, 0.55), BLUE);
  near(pdf.pixel(1, 0.75, 0.4), GREEN);
});

test("repair PDF brings back pages, and is honest about it", async ({ page }) => {
  await openTool(page, "repair-pdf", ["cut-off.pdf"]);
  await expect(page.locator(".viewer")).toBeVisible();
  const [out] = await runTool(page, "Repair PDF");
  const pages = await textOf(out!.data);
  expect(pages.length).toBeGreaterThan(2);
  expect(pages[0]).toBe("1");
  await expect(page.getByText("Some parts could not be saved")).toBeVisible();
  await openTool(page, "repair-pdf", ["five.pdf"]);
  const [fine] = await runTool(page, "Repair PDF");
  expect(await textOf(fine!.data)).toEqual(["1", "2", "3", "4", "5"]);
  await expect(page.getByText("No damage was found")).toBeVisible();
});

test("repair PDF says when nothing can be done", async ({ page }) => {
  await openTool(page, "repair-pdf", ["not-really.pdf"]);
  await page.getByRole("button", { name: "Repair PDF", exact: true }).click();
  await expect(page.getByText("This file is damaged or incomplete").first()).toBeVisible();
});

/** Every byte of a PDF, with what was packed in it unpacked. */
async function everything(data: Buffer): Promise<string> {
  const doc = await PDFDocument.load(data, { updateMetadata: false });
  const parts = [data.toString("latin1")];
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    parts.push(object.toString());
    if (!(object instanceof PDFRawStream)) continue;
    try {
      parts.push(Buffer.from(decompressSync(object.contents)).toString("latin1"));
    } catch { /* Not packed this way. */ }
  }
  return parts.join("\n");
}

test("redact PDF: what was hidden is nowhere in the file", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "redact-pdf", ["secret.pdf"]);
  await page.getByRole("searchbox", { name: "Find words" }).fill("zebra-4711");
  await page.getByRole("button", { name: "Mark", exact: true }).click();
  await expect(page.getByText(/places? (was|were) marked/)).toBeVisible();
  const [out] = await runTool(page, "Redact PDF");
  const all = await everything(out!.data);
  for (const word of ["Zebra", "zebra", "Quagga", "4711", Buffer.from("Zebra").toString("hex"), "005A0065"]) expect(all.toLowerCase(), word).not.toContain(word.toLowerCase());
  const pdf = await readPdf(out!.data);
  expect(pdf.pages.map(({ text }) => text.trim())).toEqual(["Content of page 1", "", "Content of page 3"]);
  expect(pdf.pages.map(({ width, height }) => [width, height])).toEqual([[595, 842], [595, 842], [595, 842]]);
  near(pdf.pixel(1, 150 / 595, 1 - 506 / 842), [0, 0, 0], 5); // Black where the number was.
  near(pdf.pixel(1, 100 / 595, 1 - 100 / 842), [26, 128, 102], 12); // The rest of the page still looks the same.
});

test("redact PDF: a box drawn by hand, on a turned page", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "redact-pdf", ["mixed.pdf"]);
  await page.getByRole("button", { name: "Page 2", exact: true }).click();
  await drag(page, [0.4, 0.4], [0.6, 0.7]);
  await expect(page.getByText("1 box on page 2")).toBeVisible();
  const [out] = await runTool(page, "Redact PDF");
  const [before, pdf] = [await readPdf((await import("node:fs")).readFileSync("tests/.files/mixed.pdf")), await readPdf(out!.data)];
  expect(pdf.pages.map(({ width, height }) => [width, height])).toEqual(before.pages.map(({ width, height }) => [width, height]));
  near(pdf.pixel(1, 0.5, 0.55), [0, 0, 0], 5);
  near(pdf.pixel(1, 0.3, 0.55), [255, 255, 255], 5);
  expect(await textOf(out!.data)).toEqual(["1", "", "3", "4"]);
});

test("fill in a form, on the page and beside it", async ({ page }) => {
  await openTool(page, "fill-pdf", ["form.pdf"]);
  await page.getByRole("textbox", { name: "First name" }).fill("Asha");
  await page.getByRole("textbox", { name: "Notes" }).fill("one\ntwo words that need more than a single line of this field");
  await choose(page, "Country", "Japan");
  const at = await work(page);
  await page.mouse.click(...at(60 / 595, 1 - 570 / 842));
  await expect(page.getByRole("checkbox", { name: "Agree" })).toBeChecked();
  await page.mouse.click(...at(110 / 595, 1 - 530 / 842));
  await expect(page.getByRole("radio", { name: "Large" })).toBeChecked();
  await page.getByRole("button", { name: "Page 2", exact: true }).click();
  await page.getByRole("textbox", { name: "Turned" }).fill("sideways");
  const [out] = await runTool(page, "Save the form");
  const form = (await PDFDocument.load(out!.data)).getForm();
  expect(form.getTextField("person.first_name").getText()).toBe("Asha");
  expect(form.getTextField("notes").getText()).toBe("one\ntwo words that need more than a single line of this field");
  expect(form.getCheckBox("agree").isChecked()).toBe(true);
  expect(form.getRadioGroup("size").getSelected()).toBe("Large");
  expect(form.getDropdown("country").getSelected()).toEqual(["Japan"]);
  await editAgain(page);
  await page.getByText("Make the answers permanent", { exact: true }).click();
  const [flat] = await runTool(page, "Save the form");
  expect((await PDFDocument.load(flat!.data)).getForm().getFields()).toHaveLength(0);
  const { pages } = await readPdf(flat!.data);
  for (const word of ["Asha", "one", "two", "field", "Japan"]) expect(pages[0]!.text).toContain(word);
  expect(pages[1]!.text).toContain("sideways");
});

test("form answers in Hindi, and a PDF without a form", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "fill-pdf", ["form.pdf"]);
  await page.getByRole("textbox", { name: "First name" }).fill("आशा");
  // The page shows the answer while it is typed.
  const ink = () => page.locator(".crop-box img").evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 595;
    canvas.height = 842;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, 595, 842);
    return ctx.getImageData(50, 842 - 724, 200, 24).data.filter((value, i) => i % 4 === 0 && value < 128).length;
  });
  await expect.poll(ink).toBeGreaterThan(20);
  const [open] = await runTool(page, "Save the form");
  expect((await PDFDocument.load(open!.data)).getForm().getTextField("person.first_name").getText()).toBe("आशा");
  await editAgain(page);
  await page.getByText("Make the answers permanent", { exact: true }).click();
  await runTool(page, "Save the form");
  await expect(page.getByText("shown as pictures")).toBeVisible();
  await openTool(page, "fill-pdf", ["five.pdf"]);
  await expect(page.getByText("no fields to fill in").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Save the form" })).toBeDisabled();
});

test("PDF to images keeps the answers in a form", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "pdf-to-images", ["secret.pdf"]);
  const out = await runTool(page, "Convert to images");
  // The answer is dark letters in the field at 50 by 400, and nothing else is there.
  const places = Array.from({ length: 1600 }, (_, i): [number, number] => [(52 + (i % 80)) / 595, 1 - (402 + Math.floor(i / 80)) / 842]);
  const { colors } = await readImage(page, out[1]!.data, "image/jpeg", places);
  expect(colors.filter((color) => color[0]! < 128).length).toBeGreaterThan(20);
});

test("sign PDF: drawn, typed, and on a turned page", async ({ page }) => {
  await openTool(page, "sign-pdf", ["mixed.pdf"]);
  await expect(page.getByText("not a digital signature")).toBeVisible();
  const pad = (await page.locator(".signature-pad").boundingBox())!;
  await page.mouse.move(pad.x + 40, pad.y + 40);
  await page.mouse.down();
  await page.mouse.move(pad.x + 90, pad.y + 90, { steps: 5 });
  await page.mouse.move(pad.x + 140, pad.y + 40, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator(".box")).toHaveCount(1);
  await page.getByRole("button", { name: "Page 2", exact: true }).click();
  await expect(page.locator(".box")).toHaveCount(0);
  const at = await work(page);
  await page.mouse.click(...at(0.5, 0.5));
  await expect(page.locator(".box")).toHaveCount(1);
  const box = (await page.locator(".box").boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(2, 0); // As wide as it was drawn.
  const [out] = await runTool(page, "Sign PDF");
  const pdf = await readPdf(out!.data);
  const dark = (index: number, x1: number, y1: number, x2: number, y2: number) => {
    let count = 0;
    for (let y = y1; y < y2; y += 0.004) for (let x = x1; x < x2; x += 0.004) if (pdf.pixel(index, x, y)[2] < 180) count++;
    return count;
  };
  expect(dark(1, 0.4, 0.5, 0.6, 0.62)).toBeGreaterThan(5);
  expect(dark(1, 0.05, 0.75, 0.3, 0.95)).toBe(0);
  expect(await textOf(out!.data)).toEqual(["1", "2", "3", "4"]);
  await editAgain(page);
  await page.getByRole("button", { name: "Type", exact: true }).or(page.getByRole("radio", { name: "Type", exact: true })).click();
  await page.getByRole("textbox", { name: "Your name" }).fill("Asha Rao");
  await expect(page.locator(".box")).toHaveCount(1);
  await page.getByText("Same place on every page").click();
  await page.getByRole("button", { name: "Page 4", exact: true }).click();
  await expect(page.locator(".box")).toHaveCount(1);
  await runTool(page, "Sign PDF");
});

test("edit and remove the details of a PDF", async ({ page }) => {
  await openTool(page, "pdf-details", ["secret.pdf"]);
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Zebra-4711 title");
  await page.getByRole("textbox", { name: "Title" }).fill("नया title");
  await page.getByRole("textbox", { name: "Author" }).fill("");
  const [out] = await runTool(page, "Save details");
  const doc = await PDFDocument.load(out!.data, { updateMetadata: false });
  expect(doc.getTitle()).toBe("नया title");
  expect(doc.getAuthor()).toBeUndefined();
  expect(doc.catalog.has(PDFName.of("Metadata"))).toBe(false);
  await editAgain(page);
  await page.getByText("Remove all details", { exact: true }).click();
  const [bare] = await runTool(page, "Save details");
  const { Info } = (await PDFDocument.load(bare!.data, { updateMetadata: false })).context.trailerInfo;
  expect(Info).toBeUndefined();
  expect(await everything(bare!.data)).not.toContain("hidden copy");
});

test("extract images: the JPG byte for byte, and others as PNG", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "extract-images", ["photos.pdf"]);
  const out = await runTool(page, "Extract images");
  expect(out.map(({ name }) => name).sort()).toEqual(["photos-page-1-image-1.jpg", "photos-page-1-image-2.png"]);
  const source = await PDFDocument.load((await import("node:fs")).readFileSync("tests/.files/photos.pdf"));
  const jpg = source.context.enumerateIndirectObjects().map(([, object]) => object)
    .find((object): object is PDFRawStream => object instanceof PDFRawStream && object.dict instanceof PDFDict && object.dict.get(PDFName.of("Filter")) === PDFName.of("DCTDecode"))!;
  expect(out.find(({ name }) => name.endsWith("jpg"))!.data.equals(Buffer.from(jpg.contents))).toBe(true);
  const png = await readImage(page, out.find(({ name }) => name.endsWith("png"))!.data, "image/png", [[0.01, 0.01]]);
  expect([png.width, png.height]).toEqual([900, 700]);
  await openTool(page, "extract-images", ["five.pdf"]);
  await page.getByRole("button", { name: "Extract images", exact: true }).click();
  await expect(page.getByText("There are no pictures in this PDF").first()).toBeVisible();
});

test("fit a limit: a PDF and photos under one size", async ({ page }) => {
  test.slow();
  await needsDrawing(page);
  await openTool(page, "fit-size", ["photos.pdf", "noise.jpg", "clear.png"]);
  await choose(page, "Common limits", "500 KB");
  const [out] = await runTool(page, "Make it fit");
  expect(out!.name).toBe("documents.pdf");
  expect(out!.data.length).toBeLessThanOrEqual(500_000);
  expect(await textOf(out!.data)).toEqual(["1", "2", "3", "", ""]);
});

test("blur faces: found by itself, drawn by hand, and gone for good", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "blur-faces", ["face.png"]);
  await expect(page.getByRole("button", { name: "Blur", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Find faces" }).click();
  await expect(page.getByText("1 face was found.")).toBeVisible();
  // The eyes are at 912 and 968 by 474, in a picture of 1200 by 900.
  const box = await page.locator(".box").evaluate((el) => ["left", "top", "width", "height"].map((side) => Number.parseFloat(el.style.getPropertyValue(side))));
  expect(box[0]!).toBeLessThan(76);
  expect(box[0]! + box[2]!).toBeGreaterThan(80.6);
  expect(box[1]!).toBeLessThan(52);
  expect(box[1]! + box[3]!).toBeGreaterThan(61);
  await page.getByText("Solid color", { exact: true }).click();
  await drag(page, [0.1, 0.1], [0.3, 0.3]);
  await expect(page.locator(".box")).toHaveCount(2);
  const [out] = await runTool(page, "Blur");
  const image = await readImage(page, out!.data, "image/png", [[912 / 1200, 474 / 900], [0.2, 0.2], [0.5, 0.2]]);
  near(image.colors[0], [0, 0, 0], 3);
  near(image.colors[1], [0, 0, 0], 3);
  near(image.colors[2], [127, 166, 201], 6);
});

const SIDES = [[2, 2], [50, 30]] as const;
const looks = (data: Uint8Array) => {
  const gif = readGif(data);
  // One after the other, since they share their memory.
  return Array.from(drawFrames(data, gif), ({ image, delay }) => ({ delay, colors: SIDES.map(([x, y]) => [...image.data.slice((y * image.width + x) * 4, (y * image.width + x) * 4 + 3)]), size: [image.width, image.height] }));
};
globalThis.ImageData ??= class { data: Uint8ClampedArray; constructor(readonly width: number, readonly height: number) { this.data = new Uint8ClampedArray(width * height * 4); } } as never;

test("a GIF that moves keeps moving, and says so when it cannot", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "rotate-image", ["moving.gif"]);
  await page.getByText("Flip sideways", { exact: true }).click();
  const [out] = await runTool(page, "Rotate");
  expect(out!.name).toBe("moving-rotated.gif");
  const frames = looks(out!.data);
  expect(frames.map(({ delay }) => delay)).toEqual([100, 250, 400]);
  expect(frames[0]!.size).toEqual([60, 40]);
  for (const { colors } of frames) near(colors[0], RED); // The new squares were on the left, and are on the right now.
  const right = Array.from(drawFrames(out!.data, readGif(out!.data)), ({ image }) => [...image.data.slice((2 * 60 + 57) * 4, (2 * 60 + 57) * 4 + 3)]);
  near(right[0], RED);
  near([right[1]![0]!, right[1]![1]!], [0, 0]);
  near(right[1], BLUE); // The second one lies over the first, in the corner.
  near(right[2], GREEN);
  await openTool(page, "convert-image", ["moving.gif"]);
  await runTool(page, "Convert");
  await expect(page.getByText("Only the first frame")).toBeVisible();
});

test("crop to a preset gives its exact size", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "crop-image", ["quarters.png"]);
  await choose(page, "Shape", /US visa photo/);
  await expect(page.getByText("Saved at 600 × 600 pixels as JPG, at most 240 KB.")).toBeVisible();
  const [out] = await runTool(page, "Crop");
  expect(out!.name).toMatch(/\.jpg$/);
  expect(out!.data.length).toBeLessThanOrEqual(240_000);
  const image = await readImage(page, out!.data, "image/jpeg", [[0.1, 0.1]]);
  expect([image.width, image.height]).toEqual([600, 600]);
  near(image.colors[0], RED);
});
