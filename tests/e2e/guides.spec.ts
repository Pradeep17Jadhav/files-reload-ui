import type { Page } from "@playwright/test";
import { expect, openTool, test } from "./helpers";
import { TOOLS } from "./tool-names";

/** How far the page could be scrolled, downwards and sideways. */
const scrolls = (page: Page) => page.evaluate(() => { const { scrollHeight, clientHeight, scrollWidth, clientWidth } = document.documentElement; return [scrollHeight - clientHeight, scrollWidth - clientWidth]; });
const guide = (page: Page) => page.locator(".page.guide");
const place = (page: Page) => page.locator(".tool-page").boundingBox();

test("the guide is there until files are opened, and then nothing scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/merge-pdf/");
  await expect(guide(page)).toContainText("How to merge PDF files");
  const before = (await place(page))!;
  await openTool(page, "merge-pdf", ["five.pdf"]);
  await expect(guide(page)).toHaveCount(0);
  expect(await scrolls(page)).toEqual([0, 0]);
  // The tool stays where it was.
  const after = (await place(page))!;
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: /^Remove five/ }).click();
  await expect(guide(page)).toBeVisible();
});

test("a tool without files keeps the page still from the first click", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  for (const id of ["diff-checker", "qr-code-generator"]) {
    await page.goto(`/${id}/`);
    await expect(guide(page)).toBeVisible();
    const field = page.locator(".workspace textarea").first();
    const before = (await place(page))!;
    await field.click();
    await expect(guide(page)).toHaveCount(0);
    await field.fill("one\ntwo");
    await expect(field).toHaveValue("one\ntwo");
    expect(await scrolls(page), id).toEqual([0, 0]);
    expect(Math.abs((await place(page))!.y - before.y), id).toBeLessThanOrEqual(1);
  }
});

test("the footer leads to the guide, or opens it above work that stays as it is", async ({ page }) => {
  const open = page.getByRole("button", { name: "How to use this tool" });
  await page.goto("/split-pdf/");
  await open.click();
  await expect(guide(page).getByRole("heading").first()).toBeInViewport();
  await openTool(page, "split-pdf", ["five.pdf"]);
  await page.getByRole("textbox", { name: "Pages" }).fill("1-2, 3-5");
  await open.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("How to split a PDF");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Pages" })).toHaveValue("1-2, 3-5");
  await expect(page.locator(".file-item")).toHaveCount(1);
});

test("closed answers are in the HTML for search engines, and open with a click", async ({ page, request }) => {
  const question = "Does merging make my PDF look worse?", next = "Can I merge a PDF with JPG or PNG pictures?", answer = "Each picture becomes a page";
  expect(await (await request.get("/merge-pdf/")).text()).toContain(answer);
  await page.goto("/merge-pdf/");
  await expect(guide(page).getByRole("button", { name: question })).toHaveAttribute("aria-expanded", "true");
  await expect(guide(page).getByText(answer)).toBeHidden();
  await guide(page).getByRole("button", { name: next }).click();
  await expect(guide(page).getByText(answer)).toBeVisible();
  // Reading is not using the tool, so the guide stays.
  await expect(guide(page)).toBeVisible();
});

test("a related tool opens with its own guide", async ({ page }) => {
  await page.goto("/trim-audio/");
  await guide(page).getByRole("link", { name: /^Join audio/ }).click();
  await expect(page).toHaveTitle(/^Join audio/);
  await expect(guide(page)).toContainText("How to merge audio files into one");
  await expect(page.locator("h1")).toHaveText("Join audio");
});

test("every tool has its guide in the HTML, and it fits a narrow phone", async ({ page, request }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const { id } of TOOLS) {
    const html = await (await request.get(`/${id}/`)).text();
    expect(html, id).toContain("How to use this tool");
    expect(html, id).toMatch(/<h2[^>]*>How to /);
    expect(html, id).toMatch(/<meta name="description" content="[^"]{20,}/);
  }
  for (const id of ["merge-pdf", "ocr-pdf", "qr-code-generator", "song-details"]) {
    await page.goto(`/${id}/`);
    await expect(guide(page)).toBeVisible();
    expect((await scrolls(page))[1], id).toBe(0);
  }
});
