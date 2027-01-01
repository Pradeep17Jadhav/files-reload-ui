import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { choose, expect, needsDrawing, openTool, readImage, test } from "./helpers";

const text = (name: string, content: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(content) });
const fill = async (page: Page, before: string, after: string) => {
  await page.goto("/diff-checker/");
  await page.getByRole("textbox", { name: "Before" }).fill(before);
  await page.getByRole("textbox", { name: "After" }).fill(after);
  await page.getByRole("button", { name: "Compare", exact: true }).click();
};
const save = async (page: Page, format: "PNG" | "SVG") => {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: `Download ${format}` }).click()]);
  return { name: download.suggestedFilename(), data: readFileSync((await download.path())!) };
};
/** Gives a picture to the scanner, and returns everything that its codes say. */
const scan = async (page: Page, data: Buffer, mimeType = "image/png") => {
  await page.goto("/qr-code-scanner/");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "code", mimeType, buffer: data });
  await expect(page.locator(".found-codes")).toBeVisible();
  return page.locator(".found-codes pre").allTextContents();
};
const stored = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie);

const BEFORE = ["function area(w, h) {", "  // old way", "  return w * h;", "}", ...Array.from({ length: 20 }, (_, i) => `step(${i});`), 'const html = "<img src=x onerror=window.hacked=1>";'].join("\n");
const AFTER = BEFORE.replace("  // old way\n", "").replace("w * h", "w * h * 2").replace("src=x", "src=y");

test("diff: shows what changed, and pasted code stays text", async ({ page }) => {
  await fill(page, BEFORE, AFTER);
  await expect(page.getByText("3 lines removed")).toBeVisible();
  await expect(page.getByText("2 lines added")).toBeVisible();
  await expect(page.locator('.diff-line[data-change="added"] [data-changed]')).toHaveText([" * 2", "y"]);
  await expect(page.locator(".diff-line", { hasText: "return w * h * 2;" })).toHaveCount(1);
  await expect(page.locator(".diff-line", { hasText: "<img src=y onerror=window.hacked=1>" })).toHaveCount(1);
  expect(await page.evaluate(() => "hacked" in window || !!document.querySelector(".diff-table img"))).toBe(false);
  // The colors come from a guess.
  await expect(page.locator('.diff-line [data-color="2"]', { hasText: "function" }).first()).toBeVisible();
  // Parts without a change open with their button.
  await expect(page.getByText("step(9);")).toHaveCount(0);
  await page.getByRole("button", { name: /^Show \d+ unchanged lines$/ }).click();
  await expect(page.getByText("step(9);")).toHaveCount(2);
  await page.getByRole("button", { name: "Next change" }).click();
  await expect(page.getByText("Change 1 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Previous change" }).click();
  await expect(page.getByText("Change 2 of 2")).toBeVisible();
  await page.getByText("One column", { exact: true }).click();
  await expect(page.locator('.diff-table[data-columns="one"]')).toBeVisible();
  await page.getByRole("button", { name: "Change the texts" }).click();
  await expect(page.getByRole("textbox", { name: "Before" })).toHaveValue(BEFORE);
  // How it is shown is remembered, and never what is in it.
  expect(await stored(page)).toContain('\\"view\\":\\"one\\"');
  expect(await stored(page)).not.toMatch(/area|step|html/);
});

test("texts that are typed before the page is ready are not forgotten", async ({ page }) => {
  for (const [id, button] of [["diff-checker", "Compare"], ["qr-code-generator", "Download PNG"]] as const) {
    let open = () => {};
    const wait = new Promise<void>((resolve) => { open = resolve; });
    const html = await (await page.request.get(`/${id}/`)).text();
    const own = [...html.matchAll(/modulepreload"[^>]*href="([^"]+)"/g)].map((match) => match[1]!).find((path) => path.includes(id))!;
    await page.route(`**${own}`, async (route) => {
      await wait;
      await route.continue();
    });
    await page.goto(`/${id}/`, { waitUntil: "commit" });
    await expect(page.locator("main textarea")).toHaveCount(id === "diff-checker" ? 2 : 1);
    for (const field of await page.locator("main textarea").all()) await field.fill("early words");
    await expect(page.getByRole("button", { name: button, exact: true })).toBeDisabled();
    open();
    await expect(page.getByRole("button", { name: button, exact: true })).toBeEnabled();
    await expect(page.locator("main textarea").first()).toHaveValue("early words");
  }
});

test("diff: spaces can be ignored, and equal texts are said to be equal", async ({ page }) => {
  await fill(page, "if (a) {\n  b();\n}", "if (a) {\n\tb( );\n}");
  await expect(page.getByText("1 line removed")).toBeVisible();
  await page.getByRole("switch", { name: "Ignore spaces" }).click();
  await expect(page.getByText("Both texts are the same, apart from spaces.")).toBeVisible();
  await expect(page.locator(".diff-table")).toHaveCount(0);
});

test("diff: opens files, and turns other files away", async ({ page }) => {
  await page.goto("/diff-checker/");
  const inputs = page.locator('input[type="file"]');
  await inputs.nth(0).setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from([0x89, 0x50, 0, 0, 1]) });
  await expect(page.getByText("This is not a text file", { exact: false })).toBeVisible();
  await inputs.nth(0).setInputFiles(text("old.py", "def a():\r\n    return 1\r\n"));
  await inputs.nth(1).setInputFiles(text("new.py", "def a():\n    return 2\n"));
  await expect(page.getByText("new.py")).toBeVisible();
  await expect(page.getByText("This is not a text file", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByText("1 line removed")).toBeVisible();
  await expect(page.getByText("The files end their lines in different ways", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Colors for/ })).toContainText("Python");
});

test("diff: two files that are dropped together fill both sides", async ({ page }) => {
  await page.goto("/diff-checker/", { waitUntil: "networkidle" });
  const files = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    for (const name of ["one.py", "two.py"]) data.items.add(new File([name], name));
    return data;
  });
  await page.getByRole("textbox", { name: "Before" }).dispatchEvent("drop", { dataTransfer: files });
  await expect(page.getByRole("textbox", { name: "Before" })).toHaveValue("one.py");
  await expect(page.getByRole("textbox", { name: "After" })).toHaveValue("two.py");
  await page.getByRole("button", { name: "Swap sides" }).click();
  await expect(page.getByRole("textbox", { name: "Before" })).toHaveValue("two.py");
});

test("diff: 60,000 lines do not stop the page, and only what is near is drawn", async ({ page }) => {
  const lines = Array.from({ length: 60_000 }, (_, i) => `const value${i} = compute(${i});`);
  await page.goto("/diff-checker/");
  const inputs = page.locator('input[type="file"]');
  await inputs.nth(0).setInputFiles(text("a.js", lines.join("\n")));
  await inputs.nth(1).setInputFiles(text("b.js", lines.with(59_000, "const other = 1;").join("\n")));
  await expect(page.getByText("60,000 lines", { exact: false })).toHaveCount(2);
  // How long the page cannot answer, from one timer to the next.
  await page.evaluate(() => {
    const state = window as unknown as { worst: number };
    state.worst = 0;
    let last = performance.now();
    setInterval(() => { state.worst = Math.max(state.worst, performance.now() - last); last = performance.now(); }, 10);
  });
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByText("1 line removed")).toBeVisible();
  await page.getByRole("switch", { name: "Only changes" }).click();
  await page.getByRole("button", { name: "Next change" }).click();
  await expect(page.getByText("const other = 1;")).toBeInViewport();
  expect(await page.locator(".diff-table tr").count()).toBeLessThan(2500);
  expect(await page.evaluate(() => (window as unknown as { worst: number }).worst)).toBeLessThan(2500);
});

test("QR codes: a link is made, saved as PNG and SVG, and read again", async ({ page }) => {
  await needsDrawing(page);
  const link = "https://example.com/menu?table=4&lang=हिन्दी";
  await page.goto("/qr-code-generator/");
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeDisabled();
  await page.getByRole("textbox", { name: "Link or text" }).fill(link);
  const svg = await save(page, "SVG");
  expect(svg.name).toBe("qr-code.svg");
  expect(svg.data.toString()).toMatch(/^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  expect(svg.data.toString()).not.toMatch(/var\(|currentColor|<script/i);
  await page.getByRole("button", { name: "Look", exact: true }).click();
  await choose(page, "Size of the PNG", "500 × 500 pixels");
  await page.getByText("Dots", { exact: true }).click();
  const png = await save(page, "PNG");
  const picture = await readImage(page, png.data, "image/png", [[0, 0]]);
  expect([picture.width, picture.height, ...picture.colors[0]!]).toEqual([500, 500, 255, 255, 255, 255]);
  expect(await stored(page)).not.toContain("example.com");
  expect(await scan(page, png.data)).toEqual([link]);
  await expect(page.locator(".found-codes")).toContainText("example.com");
  // Nothing in it can be followed by a click.
  await expect(page.locator(".panel a")).toHaveCount(0);
  expect(await scan(page, svg.data, "image/svg+xml")).toEqual([link]);
});

test("QR codes: Wi-Fi and UPI keep their special characters", async ({ page }) => {
  await needsDrawing(page);
  await page.goto("/qr-code-generator/");
  await page.getByText("Wi-Fi", { exact: true }).click();
  await page.getByRole("textbox", { name: "Name of the network" }).fill('Café; "Top", \\5G:');
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeDisabled();
  await page.getByLabel("Password", { exact: true }).fill('p;a,s"s\\w:rd');
  const wifi = await save(page, "PNG");
  await page.getByText("UPI", { exact: true }).click();
  await page.getByRole("textbox", { name: "UPI ID" }).fill("not an id");
  await expect(page.getByText("A UPI ID looks like name@bank.")).toBeVisible();
  await page.getByRole("textbox", { name: "UPI ID" }).fill("ravi.k@okbank");
  await page.getByRole("textbox", { name: "Name of the receiver" }).fill("Ravi & Sons #1");
  await page.getByRole("textbox", { name: "Amount in rupees" }).fill("99.5");
  await page.getByRole("textbox", { name: "Note" }).fill("50% + tea?");
  const upi = await save(page, "PNG");
  expect(await stored(page)).not.toMatch(/Caf|s\\w|ravi/i);

  expect(await scan(page, wifi.data)).toEqual(['WIFI:T:WPA;S:Café\\; \\"Top\\"\\, \\\\5G\\:;P:p\\;a\\,s\\"s\\\\w\\:rd;;']);
  const codes = page.locator(".found-codes");
  await expect(codes.getByText('Café; "Top", \\5G:', { exact: true })).toBeVisible();
  await expect(codes.getByText('p;a,s"s\\w:rd', { exact: true })).toBeVisible();
  expect(await scan(page, upi.data)).toEqual(["upi://pay?pa=ravi.k@okbank&pn=Ravi%20%26%20Sons%20%231&am=99.50&cu=INR&tn=50%25%20%2B%20tea%3F"]);
  for (const part of ["Ravi & Sons #1", "₹99.50", "50% + tea?"]) await expect(codes.getByText(part, { exact: true })).toBeVisible();
});

test("QR codes: several in one turned picture, and a picture without any", async ({ page }) => {
  await needsDrawing(page);
  await page.goto("/qr-code-generator/");
  const made: string[] = [];
  for (const words of ["first code", "second code"]) {
    await page.getByRole("textbox", { name: "Link or text" }).fill(words);
    made.push((await save(page, "PNG")).data.toString("base64"));
  }
  const both = await page.evaluate(async (codes) => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [1600, 1000];
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#b98";
    ctx.fillRect(0, 0, 1600, 1000);
    for (const [i, code] of codes.entries()) {
      const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(code), (c) => c.charCodeAt(0))], { type: "image/png" }));
      ctx.setTransform(Math.cos(0.3), Math.sin(0.3), -Math.sin(0.3), Math.cos(0.3), 250 + i * 750, 200);
      ctx.drawImage(bitmap, 0, 0, 480, 480);
    }
    return canvas.toDataURL("image/jpeg", 0.8).split(",")[1]!;
  }, made);
  expect((await scan(page, Buffer.from(both, "base64"), "image/jpeg")).sort()).toEqual(["first code", "second code"]);
  await expect(page.locator(".found-code")).toHaveCount(2);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save as text" }).click().then(() => page.locator(".results").getByRole("button", { name: /^Download/ }).first().click())]);
  expect(readFileSync((await download.path())!, "utf8")).toContain("second code");
  await openTool(page, "qr-code-scanner", ["quarters.jpg"]);
  await expect(page.locator(".panel").getByText("No QR code was found").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Save as text" })).toBeDisabled();
});
