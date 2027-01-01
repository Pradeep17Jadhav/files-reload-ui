import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { choose, expect, readPdf, test } from "./helpers";

const fill = (page: Page, name: string, value: string) => page.getByRole("textbox", { name, exact: true }).fill(value);
const part = (page: Page, name: string) => page.getByText(name, { exact: true }).click();
const KEY = "fr-invoice-generator-business";
const kept = (page: Page) => page.evaluate((key) => localStorage.getItem(key), KEY);
const save = async (page: Page) => {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download PDF" }).click()]);
  const pdf = await readPdf(new Uint8Array(readFileSync((await download.path())!)));
  return { name: download.suggestedFilename(), pages: pdf.pages.length, text: pdf.pages.map(({ text }) => text).join(" ").replace(/\s+/g, " ") };
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  test.skip(await page.evaluate(() => typeof OffscreenCanvas === "undefined"), "This browser build has no OffscreenCanvas.");
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/invoice-generator/");
});

test("invoice: the tax follows the place of supply, and the sums are exact", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeDisabled();
  await part(page, "You");
  await fill(page, "Business name", "Jadhav Traders");
  await fill(page, "GSTIN", "27AAPFU0939F1ZW");
  await expect(page.getByText("This GSTIN has a mistake in it")).toBeVisible();
  await fill(page, "GSTIN", "27aapfu0939f1zv");
  await expect(page.getByText("This GSTIN has a mistake in it")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "State", exact: true })).toContainText("Maharashtra");
  await part(page, "Customer");
  await fill(page, "Name", "Asha Patil");
  await choose(page, "State", /Maharashtra/);
  await part(page, "Items");
  await fill(page, "Description", "Cotton shirt");
  await fill(page, "HSN or SAC", "6205");
  await fill(page, "Quantity", "3");
  await fill(page, "Price (₹)", "99.99");
  const within = await save(page);
  expect(within.name).toBe("tax-invoice-INV-001.pdf");
  for (const words of ["TAX INVOICE", "Jadhav Traders", "27AAPFU0939F1ZV", "Asha Patil", "6205", "299.97", "27.00 (9%)", "354.00", "Rupees three hundred fifty-four only"]) expect(within.text).toContain(words);
  expect(within.text).not.toContain("IGST");
  await part(page, "Customer");
  await choose(page, "State", /Karnataka/);
  const between = await save(page);
  expect(between.text).toContain("IGST");
  expect(between.text).toContain("53.99");
  expect(between.text).not.toContain("CGST");
  // Everything is used without moving the page.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

test("invoice: many items take several pages, and Indian scripts are saved as pictures", async ({ page }) => {
  await choose(page, "Kind of document", "Receipt");
  await part(page, "You");
  await fill(page, "Business name", "जाधव ट्रेडर्स");
  await part(page, "Items");
  for (let i = 1; i <= 45; i++) {
    if (i > 1) await page.getByRole("button", { name: "Add an item" }).click();
    const item = page.getByRole("region", { name: `Item ${i}`, exact: true });
    await item.getByRole("textbox", { name: "Description" }).fill(`Thing ${i}`);
    await item.getByRole("textbox", { name: "Price (₹)" }).fill("100000");
  }
  await expect(page.getByText("Some words are in a script that is saved as a picture.")).toBeVisible();
  const { pages, text } = await save(page);
  expect(pages).toBeGreaterThan(1);
  expect(text).toContain("RECEIPT");
  expect(text).toContain("45,00,000.00");
  expect(text).toContain("Rupees forty-five lakh only");
  expect(text).not.toMatch(/GST/);
});

test("invoice: details are only kept when somebody asks for it, and go when it is turned off", async ({ page }) => {
  await part(page, "You");
  await fill(page, "Business name", "Jadhav Traders");
  expect(await kept(page)).toBeNull();
  await page.getByRole("switch", { name: "Remember my details in this browser" }).click();
  expect(await kept(page)).toContain("Jadhav Traders");
  page.once("dialog", (dialog) => void dialog.accept());
  await page.reload();
  await part(page, "You");
  await expect(page.getByRole("textbox", { name: "Business name" })).toHaveValue("Jadhav Traders");
  await part(page, "Customer");
  await fill(page, "Name", "Asha Patil");
  expect(await kept(page)).not.toContain("Asha");
  await part(page, "You");
  await page.getByRole("switch", { name: "Remember my details in this browser" }).click();
  expect(await kept(page)).toBeNull();
});
