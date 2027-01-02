import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { fixture } from "./fixtures";
import { expect, test } from "./helpers";

const stored = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie);
const box = (page: Page, name: string) => page.getByRole("region", { name, exact: true }).locator("pre");
const saved = async (page: Page) => {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download", exact: true }).click()]);
  return { name: download.suggestedFilename(), data: readFileSync((await download.path())!) };
};

test("JSON: is formatted without changing a number, and a mistake is shown at its place", async ({ page }) => {
  await page.goto("/json-formatter/");
  const input = page.getByRole("textbox", { name: "Your JSON" });
  await input.fill('{"b":12345678901234567890,"a":"<img src=x onerror=window.hacked=1>"}');
  await expect(box(page, "Result")).toHaveText('{\n  "b": 12345678901234567890,\n  "a": "<img src=x onerror=window.hacked=1>"\n}\n', { useInnerText: false });
  await expect(page.getByText("Valid JSON")).toBeVisible();
  await expect(page.locator(".code-box [data-color]").first()).toBeVisible();
  await page.getByRole("switch", { name: "Sort by name" }).click();
  await page.getByText("One line", { exact: true }).click();
  await expect(box(page, "Result")).toHaveText('{"a":"<img src=x onerror=window.hacked=1>","b":12345678901234567890}');
  expect((await saved(page)).data.toString()).toBe('{"a":"<img src=x onerror=window.hacked=1>","b":12345678901234567890}');
  await input.fill('{\n  "a": 1,\n}');
  await expect(page.getByText("Line 2, letter 9: There is a comma behind the last entry.")).toBeVisible();
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  // The look is remembered, and never what was typed.
  expect(await stored(page)).toContain("sort");
  expect(await stored(page)).not.toMatch(/12345|img/);
});

test("JSON: a very long one does not freeze the page", async ({ page }) => {
  await page.goto("/json-formatter/");
  const text = JSON.stringify(Array.from({ length: 60_000 }, (_, i) => ({ id: i, name: `name ${i}`, tags: ["a", "b"] })));
  await page.evaluate(() => {
    const own = window as unknown as { longest: number };
    own.longest = 0;
    let last = performance.now();
    setInterval(() => { own.longest = Math.max(own.longest, performance.now() - last); last = performance.now(); }, 10);
  });
  await page.locator('input[type="file"]').setInputFiles({ name: "long.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await expect(page.getByText(/^Only the first 100,000 of [\d,]+ letters are shown/)).toBeVisible({ timeout: 20_000 });
  expect(JSON.parse((await saved(page)).data.toString())).toHaveLength(60_000);
  expect(await page.evaluate(() => (window as unknown as { longest: number }).longest)).toBeLessThan(4000);
});

test("Base64: text and files go there and back", async ({ page }) => {
  await page.goto("/base64-encode-decode/");
  await page.getByRole("textbox", { name: "Text or file" }).fill("नमस्ते ₹100");
  await expect(box(page, "Base64")).toHaveText(Buffer.from("नमस्ते ₹100").toString("base64"));
  await page.getByText("Decode", { exact: true }).click();
  await expect(box(page, "Text or file")).toHaveText("नमस्ते ₹100");
  const picture = readFileSync(fixture("quarters.jpg"));
  await page.getByRole("textbox", { name: "Base64" }).fill(picture.toString("base64"));
  await expect(page.getByText(/^This is a file, not text: JPG/)).toBeVisible();
  await expect(page.getByRole("img", { name: "The decoded picture" })).toBeVisible();
  const back = await saved(page);
  expect(back.name).toBe("decoded.jpg");
  expect(back.data.equals(picture)).toBe(true);
  await page.getByRole("textbox", { name: "Base64" }).fill("abc*");
  await expect(page.getByText("“*” does not belong in Base64.")).toBeVisible();
  await page.getByText("Encode", { exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles(fixture("quarters.jpg"));
  await page.getByRole("switch", { name: "As a data address" }).click();
  await expect(box(page, "Base64")).toContainText("data:image/jpeg;base64,/9j/");
  expect((await saved(page)).data.toString()).toBe(`data:image/jpeg;base64,${picture.toString("base64")}`);
});

test("JWT: shows what is in a token, and always says that the signature is not checked", async ({ page }) => {
  await page.goto("/jwt-decoder/");
  await expect(page.getByText(/^This does not check the signature/)).toBeVisible();
  const token = [{ alg: "HS256" }, { name: "secret-person", exp: 1000000000 }].map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
  await page.getByRole("textbox", { name: "Your token" }).fill(`${token}.c2ln`);
  await expect(box(page, "Payload").first()).toContainText('"name": "secret-person"');
  await expect(page.getByText("Expired", { exact: true })).toBeVisible();
  await expect(page.getByText(/^This does not check the signature/)).toBeVisible();
  expect(await stored(page)).not.toMatch(/eyJ|secret/);
  await page.getByRole("textbox", { name: "Your token" }).fill("hello");
  await expect(page.getByText(/^This is not a JWT/)).toBeVisible();
});

test("hashes: of a text and of a file, compared with the expected one", async ({ page }) => {
  await page.goto("/hash-generator/");
  await page.getByRole("textbox", { name: "Text or file" }).fill("abc");
  await expect(page.getByText("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")).toBeVisible();
  await expect(page.getByText("Not safe for security")).toHaveCount(2);
  await page.locator('input[type="file"]').setInputFiles(fixture("five.pdf"));
  const hash = createHash("sha512").update(readFileSync(fixture("five.pdf"))).digest("hex");
  await page.getByLabel("Compare with").fill(hash.toUpperCase());
  await expect(page.getByText("It matches the SHA-512 hash.")).toBeVisible();
  await page.getByLabel("Compare with").fill("abc");
  await expect(page.getByText("It matches none of these hashes.")).toBeVisible();
});

test("what is typed before the page is ready is not forgotten", async ({ page }) => {
  for (const [id, label, early, later] of [
    ["json-formatter", "Your JSON", "[1]", "Valid JSON"],
    ["base64-encode-decode", "Text or file", "Ravi", "UmF2aQ=="],
    ["jwt-decoder", "Your token", "eyJhbGciOiJub25lIn0.eyJhIjoxfQ.", "This token says that it is not signed at all."],
    ["hash-generator", "Text or file", "abc", "MD5"],
    ["invoice-generator", "Number", "A-77", "Type the name of your business."],
  ] as const) {
    let open = () => {};
    const wait = new Promise<void>((resolve) => { open = resolve; });
    const html = await (await page.request.get(`/${id}/`)).text();
    const own = [...html.matchAll(/modulepreload"[^>]*href="([^"]+)"/g)].map((match) => match[1]!).find((path) => path.includes(id))!;
    await page.route(`**${own}`, async (route) => {
      await wait;
      await route.continue();
    });
    await page.goto(`/${id}/`, { waitUntil: "commit" });
    const field = page.locator(".workspace").getByRole("textbox", { name: label, exact: true });
    await field.fill(early);
    open();
    await expect(page.locator(".workspace").getByText(later).first(), id).toBeVisible();
    // Writing in another place shows whether the page knows the text: what it does not know is put back.
    await field.press("End");
    await field.pressSequentially(" ");
    await expect(field, id).toHaveValue(`${early} `);
  }
});

test("regex: a pattern typed before the page is ready is not forgotten", async ({ page }) => {
  let open = () => {};
  const wait = new Promise<void>((resolve) => { open = resolve; });
  const html = await (await page.request.get("/regex-tester/")).text();
  const own = [...html.matchAll(/modulepreload"[^>]*href="([^"]+)"/g)].map((match) => match[1]!).find((path) => path.includes("regex-tester"))!;
  await page.route(`**${own}`, async (route) => {
    await wait;
    await route.continue();
  });
  await page.goto("/regex-tester/", { waitUntil: "commit" });
  await page.getByRole("textbox", { name: "Pattern" }).fill("a+");
  await page.getByRole("textbox", { name: "Text to search" }).fill("aa b a");
  await expect(page.getByText("2 matches")).toHaveCount(0);
  open();
  await expect(page.getByText("2 matches")).toBeVisible();
});

test("regex: matches, groups and replacing, and a pattern that never ends is stopped", async ({ page, browserName }) => {
  await page.goto("/regex-tester/");
  await page.getByRole("textbox", { name: "Pattern" }).fill("(?<user>\\w+)@(\\w+)");
  await page.getByRole("textbox", { name: "Text to search" }).fill("asha@example\nravi@test");
  await expect(page.getByText("2 matches")).toBeVisible();
  await expect(page.locator(".code-box mark")).toHaveText(["asha@example", "ravi@test"]);
  await expect(page.locator(".regex-list > li").nth(1)).toContainText("Group user ravi");
  await page.getByText("Replace", { exact: true }).click();
  await page.getByLabel("Replace with").fill("$2");
  await expect(box(page, "Text after replacing")).toHaveText("example\ntest");
  await page.getByText("Find", { exact: true }).click();
  await page.getByRole("textbox", { name: "Pattern" }).fill("(a");
  await expect(page.getByText(/^This pattern is not valid: /)).toBeVisible();
  await page.getByRole("textbox", { name: "Pattern" }).fill("^(a+)+$");
  await page.getByRole("textbox", { name: "Text to search" }).fill(`${"a".repeat(60)}!`);
  // Safari gives up on such a pattern by itself after about a second, and then says that nothing matches.
  const ended = browserName === "webkit" ? /^(This pattern takes too long|No match$)/ : /^This pattern takes too long/;
  await expect(page.getByText(ended).first()).toBeVisible({ timeout: 10_000 });
  // The next one works again.
  await page.getByRole("textbox", { name: "Pattern" }).fill("a+!");
  await expect(page.getByText("1 match", { exact: true })).toBeVisible();
  expect(await stored(page)).not.toContain("a+");
});

test("passwords: follow the choices, and are not stored", async ({ page }) => {
  await page.goto("/password-generator/");
  const password = page.locator(".passwords code");
  await expect(password).toHaveCount(1);
  const first = (await password.textContent())!;
  expect(first).toHaveLength(20);
  expect(await stored(page)).not.toContain(first);
  await page.getByRole("button", { name: "Generate again" }).click();
  await expect(password).not.toHaveText(first);
  await page.getByText("10", { exact: true }).click();
  await expect(password).toHaveCount(10);
  await page.getByText("PIN", { exact: true }).click();
  await expect(password.first()).toHaveText(/^\d{6}$/);
});
