import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { init, type WrappedPdfiumModule } from "@embedpdf/pdfium";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { fixture } from "./fixtures";

const require = createRequire(import.meta.url);

/** Every test watches the network: only GETs to our own address, and nothing may break the security policy. */
export const test = base.extend<{ watched: void; provoked: { text: string; file: RegExp }[] }>({
  /** Errors that a test causes on purpose: exactly these words, about exactly this file. */
  provoked: async ({}, use) => use([]),
  watched: [async ({ page, baseURL, provoked }, use) => {
    const problems: string[] = [];
    page.context().on("request", (request) => {
      const url = request.url();
      // Edge shows its own download window as a page of this browser.
      if (/^(blob|data|edge):/.test(url)) return;
      if (request.method() !== "GET" || !url.startsWith(`${baseURL}/`) || url.includes("?")) problems.push(`${request.method()} ${url}`);
    });
    // Firefox: a request that was stopped because the test moved on.
    const stopped = (text: string) => text.includes("NS_BINDING_ABORTED");
    const expected = (text: string, url: string) => provoked.some((one) => one.text === text && one.file.test(url));
    page.on("console", (message) => { if (message.type() === "error" && !stopped(message.text()) && !expected(message.text(), message.location().url)) problems.push(message.text()); });
    page.on("pageerror", (error) => {
      if (!stopped(error.message)) problems.push(`page error: ${error.message}`);
    });
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };

/** Playwright's WebKit for Windows cannot draw in workers, which Safari can since 16.4. */
export async function needsDrawing(page: Page): Promise<void> {
  await page.goto("/");
  test.skip(await page.evaluate(() => typeof OffscreenCanvas === "undefined"), "This browser build has no OffscreenCanvas.");
}

export async function openTool(page: Page, id: string, files: string[]): Promise<void> {
  await page.goto(`/${id}/`);
  await page.locator('input[type="file"]').first().setInputFiles(files.map(fixture));
  await expect(page.locator(".file-item")).toHaveCount(files.length);
  await expect(page.getByText("Reading…")).toHaveCount(0);
}

/** Grabs one thing and lets go of it over another one: over its left or upper part to put it before, else after. */
export async function dragTo(page: Page, from: Locator, to: Locator, place: "before" | "after"): Promise<void> {
  const [a, b] = [(await from.boundingBox())!, (await to.boundingBox())!];
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 3);
  await page.mouse.down();
  const part = place === "before" ? 0.2 : 0.8;
  await page.mouse.move(b.x + b.width * part, b.y + b.height * part, { steps: 8 });
  await expect(page.locator(".drag-ghost")).toBeVisible();
  await page.mouse.move(b.x + b.width * part, b.y + b.height * part + 1);
  await page.waitForTimeout(60); // Two frames, to mark the place.
  await page.mouse.up();
  await expect(page.locator(".drag-ghost")).toHaveCount(0);
}

/** Opens a list and picks one of its choices. */
export const choose = async (page: Page, label: string, option: string | RegExp) => {
  await page.getByRole("button", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option }).click();
};
/** The page or picture that is worked on, for clicks and drags at parts of it. */
export const work = async (page: Page) => {
  const box = (await page.locator(".crop-box").boundingBox())!;
  return (x: number, y: number) => [box.x + x * box.width, box.y + y * box.height] as const;
};
export const drag = async (page: Page, from: [number, number], to: [number, number]) => {
  const at = await work(page);
  await page.mouse.move(...at(...from));
  await page.mouse.down();
  await page.mouse.move(...at(...to), { steps: 6 });
  await page.mouse.up();
};

/** Goes back from the result to the options, if there is a result. */
export async function editAgain(page: Page): Promise<void> {
  const options = page.getByRole("button", { name: "Options", exact: true }).or(page.getByRole("radio", { name: "Options", exact: true }));
  if (await options.count()) await options.click();
}

/** Takes the result to another tool: with its own button, or out of the menu with all of them. */
export async function goOn(page: Page, tool: string): Promise<void> {
  await expect(page.locator(".results h2")).toBeVisible({ timeout: 40_000 });
  const button = page.locator(".next-tools").getByRole("button", { name: tool, exact: true });
  if (await button.count()) await button.click();
  else {
    await page.getByRole("button", { name: "More tools" }).click();
    await page.getByRole("menuitem", { name: tool, exact: true }).click();
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(tool);
}

export interface Saved {
  name: string;
  data: Buffer;
}

/** Presses the main button, waits for the results and downloads each of them. */
export async function runTool(page: Page, label: string): Promise<Saved[]> {
  await editAgain(page);
  const button = page.getByRole("button", { name: label, exact: true });
  await expect(button).toBeEnabled();
  await button.click();
  return results(page);
}

let kept = 0;

export async function results(page: Page): Promise<Saved[]> {
  // Reaching a target size means saving several times, which is slow when many tests share the computer.
  await expect(page.locator(".results h2")).toBeVisible({ timeout: 40_000 });
  const saved: Saved[] = [];
  const buttons = page.locator(".results").getByRole("button", { name: /^Download (?!all as ZIP)/ });
  for (let i = 0; i < await buttons.count(); i++) {
    const [download] = await Promise.all([page.waitForEvent("download"), buttons.nth(i).click()]);
    saved.push({ name: download.suggestedFilename(), data: readFileSync((await download.path())!) });
  }
  // KEEP=folder keeps what the tools made, to open it in other programs.
  if (process.env["KEEP"]) for (const { name, data } of saved) writeFileSync(join(process.env["KEEP"], `${++kept}-${process.pid}-${name}`), data);
  return saved;
}

let engine: Promise<WrappedPdfiumModule> | undefined;
export interface ReadPdf {
  pages: { width: number; height: number; text: string }[];
  pixel(page: number, x: number, y: number): [number, number, number];
}

/** Reads a PDF with PDFium, apart from the app. Positions are parts of the page, from the top left. */
export async function readPdf(data: Uint8Array, password = ""): Promise<ReadPdf> {
  const m = await (engine ??= init({ wasmBinary: readFileSync(require.resolve("@embedpdf/pdfium/pdfium.wasm")).buffer as ArrayBuffer }).then((module) => {
    module.PDFiumExt_Init();
    return module;
  }));
  const { pdfium } = m as unknown as { pdfium: { HEAPU8: Uint8Array; wasmExports: { malloc(n: number): number } } };
  const at = pdfium.wasmExports.malloc(data.length);
  pdfium.HEAPU8.set(data, at);
  const doc = m.FPDF_LoadMemDocument(at, data.length, password);
  if (!doc) throw new Error(`PDFium error ${m.FPDF_GetLastError()}`);
  const pages = Array.from({ length: m.FPDF_GetPageCount(doc) }, (_, i) => {
    const page = m.FPDF_LoadPage(doc, i);
    const text = m.FPDFText_LoadPage(page);
    const count = m.FPDFText_CountChars(text);
    let words = "";
    for (let c = 0; c < count; c++) words += String.fromCodePoint(m.FPDFText_GetUnicode(text, c) || 32);
    const result = { width: m.FPDF_GetPageWidthF(page), height: m.FPDF_GetPageHeightF(page), text: words };
    m.FPDFText_ClosePage(text);
    m.FPDF_ClosePage(page);
    return result;
  });
  return {
    pages,
    pixel(index, x, y) {
      const page = m.FPDF_LoadPage(doc, index);
      const w = Math.round(pages[index]!.width);
      const h = Math.round(pages[index]!.height);
      const bitmap = m.FPDFBitmap_Create(w, h, 0);
      m.FPDFBitmap_FillRect(bitmap, 0, 0, w, h, 0xffffffff);
      m.FPDF_RenderPageBitmap(bitmap, page, 0, 0, w, h, 0, 0x11);
      const p = m.FPDFBitmap_GetBuffer(bitmap) + (Math.floor(y * h) * w + Math.floor(x * w)) * 4;
      const color = [...pdfium.HEAPU8.slice(p, p + 3)] as [number, number, number];
      m.FPDFBitmap_Destroy(bitmap);
      m.FPDF_ClosePage(page);
      return color;
    },
  };
}

/** Reads a picture with the browser: its size, and the color at some places given as parts of it. */
export function readImage(page: Page, data: Buffer, type: string, points: [number, number][] = []) {
  return page.evaluate(async ([base64, mime, places]) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: mime }));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    return {
      width: bitmap.width,
      height: bitmap.height,
      colors: places.map(([x, y]) => [...ctx.getImageData(Math.floor(x * (bitmap.width - 1)), Math.floor(y * (bitmap.height - 1)), 1, 1).data]),
    };
  }, [data.toString("base64"), type, points] as const);
}

export function near(actual: readonly number[] | undefined, expected: readonly number[], tolerance = 40): void {
  expect(actual, `${actual} should be close to ${expected}`).toBeDefined();
  expected.forEach((value, i) => expect(Math.abs(actual![i]! - value), `${actual} should be close to ${expected}`).toBeLessThanOrEqual(tolerance));
}
export const RED = [255, 0, 0];
export const GREEN = [0, 255, 0];
export const BLUE = [0, 0, 255];
export const YELLOW = [255, 255, 0];
