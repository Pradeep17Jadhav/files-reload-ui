import { expect, needsDrawing, openTool, results, test } from "./helpers";
import { TOOLS } from "./tool-names";

/** Tools with "pdf" or "pages" in their name open a PDF, except those that make one out of pictures. */
const PDF_ONLY = /^(?!images-to-|scan-to-)(.*pdf|.*pages$|page-numbers|pages-per-sheet|extract-images)/;

for (const part of [0, 1]) {
  test(`fits a narrow phone, and every control has a name, part ${part + 1}`, async ({ page }) => {
    await needsDrawing(page);
    await page.setViewportSize({ width: 320, height: 640 });
    for (const { id } of TOOLS.filter((_, i) => i % 2 === part)) {
      const file = id === "unlock-pdf" ? "locked.pdf" : PDF_ONLY.test(id) ? "five.pdf" : "quarters.jpg";
      await openTool(page, id, [file]);
      const found = await page.evaluate(() => ({
        wide: document.documentElement.scrollWidth - innerWidth,
        nameless: [...document.querySelectorAll<HTMLElement>("button, a[href], input:not([type=hidden]), [role=slider], [role=switch]")]
          .filter((el) => el.checkVisibility() && !el.closest("[aria-hidden=true]") && !(
            el.textContent?.trim() || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.title || (el as HTMLInputElement).labels?.length
          )).map((el) => el.outerHTML.slice(0, 160)),
        pictures: [...document.querySelectorAll("img:not([alt])")].length,
      }));
      expect(found, id).toEqual({ wide: expect.any(Number), nameless: [], pictures: 0 });
      expect(found.wide, `${id} scrolls sideways`).toBeLessThanOrEqual(0);
    }
  });
}

test("a whole job with only the keyboard", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari only moves to buttons with Tab when the user turns that on.");
  await openTool(page, "rearrange-pdf", ["five.pdf"]);
  const go = async (name: string) => {
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      const here = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        return { name: el.getAttribute("aria-label") ?? el.innerText?.trim(), ring: getComputedStyle(el).outlineStyle !== "none" || getComputedStyle(el).boxShadow !== "none" };
      });
      if (here.name === name) {
        expect(here.ring, `${name} shows where the focus is`).toBe(true);
        return;
      }
    }
    throw new Error(`Tab never reached ${name}`);
  };
  await go("Move later: Page 1");
  await page.keyboard.press("Enter");
  await go("Save PDF");
  await page.keyboard.press("Enter");
  expect(await results(page)).toHaveLength(1);
});

test("the pages with all tools fit a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/pdf/", "/image/"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
});
