import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { INFO_PAGES } from "../../src/app/infoPages";
import { OWNER } from "../../src/app/owner";
import { BUILT_WITH, PROJECTS } from "../../src/lib/projects";
import { expect, needsDrawing, openTool, readPdf, runTool, test } from "./helpers";
import { TOOLS } from "./tool-names";
import { fixture } from "./fixtures";

test("home page: search, and tools that fit the dropped files", async ({ page }) => {
  await needsDrawing(page);
  await page.goto("/");
  await page.getByRole("searchbox").fill("password");
  await expect(page.locator(".tool-grid li")).toHaveCount(3);
  await page.getByRole("searchbox").fill("zzz");
  await expect(page.getByText("No tool matches that")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles([fixture("five.pdf"), fixture("quarters.jpg")]);
  await expect(page.locator(".tool-grid li")).toHaveCount(3); // Merge, OCR, and Make files fit a limit.
  await expect(page.locator(".hero-drop")).toContainText("five.pdf");
  await expect(page.locator(".hero-drop")).toContainText("quarters.jpg");
  await page.locator(".tool-grid").getByRole("link", { name: "Merge PDF" }).click();
  await expect(page.locator(".file-item")).toHaveCount(2);
});

test("home page: every tool is in one section, and the sections can be only for PDFs or images", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".tool-grid li")).toHaveCount(TOOLS.length);
  await expect(page.locator(".topic")).toHaveCount(18);
  await page.getByText("Images 24", { exact: true }).click();
  await expect(page.locator(".tool-grid li")).toHaveCount(24);
  await expect(page.getByRole("heading", { name: "Arrange PDF pages" })).toHaveCount(0);
});

test("PDF and image tools have pages of their own, with links from the home page and the menus", async ({ page }) => {
  for (const [path, door, count, heading] of [["/video/", /^All 4 video tools/, 4, "4 free video tools, right in your browser"], ["/code/", /^All 9 text and code tools/, 9, "9 free text and code tools, right in your browser"], ["/pdf/", /^All 29 PDF tools/, 29, "29 free PDF tools, right in your browser"], ["/image/", /^All 24 image tools/, 24, "24 free image tools, right in your browser"], ["/audio/", /^All 18 audio tools/, 18, "18 free audio tools, right in your browser"]] as const) {
    await page.goto("/");
    await page.locator(".doors").getByRole("link", { name: door }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.locator(".tool-grid li")).toHaveCount(count);
    await expect(page.locator(".topic")).toHaveCount(path === "/video/" ? 2 : 4);
    await expect(page.getByRole("link", { name: /^Your files never leave your device/ })).toBeVisible();
  }
  await page.getByRole("searchbox").fill("ringtone");
  await expect(page.locator(".tool-grid li")).toHaveCount(1);
});

test("the menus show every tool, fit a laptop, and lead to sections", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto("/");
  const bar = page.getByRole("navigation", { name: "Main" });
  for (const [menu, count] of [["PDF", 29], ["Images", 24], ["Audio", 18], ["Video", 4], ["Text and code", 9]] as const) {
    await bar.getByRole("button", { name: menu, exact: true }).click();
    const list = bar.locator("ul ul:visible");
    // The page with all of them, and the topics.
    await expect(list.getByRole("link")).toHaveCount(count + (menu === "Video" ? 2 : 4) + 1);
    const box = (await list.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(650);
    expect(box.x + box.width).toBeLessThanOrEqual(1366);
    expect(await list.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    expect(await list.evaluate((el) => [...el.querySelectorAll("a *")].filter((part) => part.clientWidth && part.scrollWidth > part.clientWidth + 1).map((part) => part.textContent)), `${menu}: names that are cut off`).toEqual([]);
  }
  await page.keyboard.press("Escape");
  // The last menu begins far to the right, and must not leave the window on either side.
  for (const width of [1152, 1280, 1376]) {
    await page.setViewportSize({ width, height: 650 });
    await bar.getByRole("button", { name: "Text and code", exact: true }).click();
    const box = (await bar.locator("ul ul:visible").boundingBox())!;
    expect(box.x, `${width}`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `${width}`).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
  }
  await bar.getByRole("button", { name: "Images", exact: true }).click();
  await bar.getByRole("link", { name: "Make something new" }).click();
  await expect(page).toHaveURL("/image/#create");
  await expect(page.locator("#create")).toBeInViewport();
});

test("a tool opens from the menu although the site was updated in the meantime", async ({ page, provoked }) => {
  // Chromium says so about the file that is gone below. Nothing else may go wrong.
  provoked.push({ text: 'Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html". Strict MIME type checking is enforced for module scripts per HTML spec.', file: /\/assets\/merge-pdf-[^/]+\.js$/ });
  await page.goto("/rotate-pdf/");
  // The file of the old version is gone, until the page is loaded for real.
  let gone = true;
  page.on("framenavigated", () => { gone = false; });
  await page.route(/assets\/merge-pdf-/, (route) => (gone ? route.fulfill({ status: 200, contentType: "text/html", body: "" }) : route.continue()));
  const bar = page.getByRole("navigation", { name: "Main" });
  await bar.getByRole("button", { name: "PDF", exact: true }).click();
  await bar.getByRole("link", { name: "Merge PDF" }).click();
  await expect(page).toHaveURL("/merge-pdf/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Merge PDF");
});

test("no engine is downloaded before a file is added", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  await page.goto("/", { waitUntil: "networkidle" });
  await page.goto("/compress-pdf/", { waitUntil: "networkidle" });
  expect(asked.filter((url) => /\.wasm|worker/.test(url))).toEqual([]);
});

test("one bad file never stops the others", async ({ page }) => {
  await openTool(page, "compress-pdf", ["damaged.pdf", "five.pdf", "locked.pdf", "restricted.pdf", "empty.pdf", "not-really.pdf"]);
  await expect(page.locator(".error-text")).toHaveCount(5);
  await expect(page.getByText("This PDF is protected.")).toHaveCount(2);
  await expect(page.getByText("This file is empty.")).toBeVisible();
  const out = await runTool(page, "Compress PDF");
  expect(out).toHaveLength(1);
});

test("the type comes from the content, and other files are turned away", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "convert-image", ["wrong-extension.png"]);
  await expect(page.getByText(/^JPG · /)).toBeVisible();
  await page.goto("/convert-image/");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "notes.png", mimeType: "image/png", buffer: Buffer.from("just some text") });
  await expect(page.getByText("This type of file is not supported.")).toBeVisible();
});

test("names in Hindi and with emoji, and a ZIP of everything", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "round-corners", ["फ़ोटो 📷.jpg", "quarters.jpg", "quarters.png"]);
  const out = await runTool(page, "Round corners");
  expect(out.map(({ name }) => name)).toContain("फ़ोटो 📷-rounded.png");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download all as ZIP" }).click()]);
  const files = unzipSync(readFileSync((await download.path())!));
  expect(Object.keys(files).sort()).toEqual(["quarters-rounded (2).png", "quarters-rounded.png", "फ़ोटो 📷-rounded.png"]);
});

test("a signed PDF gets a warning", async ({ page }) => {
  await openTool(page, "rotate-pdf", ["signed.pdf"]);
  await expect(page.getByText("This PDF is digitally signed.")).toBeVisible();
});

test("500 pages: pictures only for what is near the screen", async ({ page }) => {
  await openTool(page, "remove-pages", ["long.pdf"]);
  await expect(page.locator(".page-card")).toHaveCount(500);
  await expect(page.locator(".sheet img").first()).toBeVisible();
  expect(await page.locator(".sheet img").count()).toBeLessThan(120);
  await page.locator(".page-card").last().evaluate((card) => card.scrollIntoView());
  await expect(page.locator(".page-card").last().locator("img")).toBeVisible();
  await page.getByRole("textbox", { name: "Pages" }).fill("1-499");
  const [out] = await runTool(page, "Remove pages");
  const { pages } = await readPdf(out!.data);
  expect(pages.map(({ text }) => text.trim())).toEqual(["Content of page 500"]);
  expect(out!.data.length).toBeLessThan(5000); // The other 499 are really gone.
});

test("a 48 megapixel photo", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "resize-image", ["big.jpg"]);
  await page.getByText("Percent", { exact: true }).click();
  await page.getByRole("slider", { name: "Scale" }).fill("10");
  const [out] = await runTool(page, "Resize");
  expect(out!.data.length).toBeGreaterThan(1000);
});

test("cancel stops the work, and it can start again", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "convert-image", ["big.jpg"]);
  await page.getByRole("button", { name: "Format", exact: true }).click();
  await page.getByRole("option", { name: "AVIF" }).click();
  await page.getByRole("button", { name: "Convert", exact: true }).click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Convert", exact: true })).toBeEnabled({ timeout: 2000 });
  await page.getByRole("button", { name: "Format", exact: true }).click();
  await page.getByRole("option", { name: "BMP" }).click();
  expect(await runTool(page, "Convert")).toHaveLength(1);
});

test("asks before results are lost", async ({ page }) => {
  await openTool(page, "protect-pdf", ["five.pdf"]);
  await page.getByLabel("Password", { exact: true }).fill("a");
  await page.getByLabel("Repeat the password", { exact: true }).fill("a");
  await page.getByRole("button", { name: "Protect PDF", exact: true }).click();
  await expect(page.locator(".results")).toBeVisible();
  await page.getByRole("link", { name: "FilesReload home" }).click();
  await page.getByRole("button", { name: "Stay here" }).click();
  await expect(page.locator(".results")).toBeVisible();
  await page.getByRole("link", { name: "FilesReload home" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL("/");
});

test("nothing about files is stored", async ({ page }) => {
  await needsDrawing(page);
  await openTool(page, "watermark-pdf", ["five.pdf"]);
  await page.getByRole("textbox", { name: "Text to show" }).fill("very private words");
  await runTool(page, "Add watermark");
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie);
  expect(stored).not.toContain("private");
  expect(stored).not.toContain("five");
});

test("the promise about files is on the home page, the privacy page and every tool", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("PDF, image, audio and video tools that never upload your files");
  const promise = page.getByRole("region", { name: "Your files never leave your device" });
  await expect(promise).toBeInViewport();
  for (const point of ["Works in your browser", "Nothing is uploaded", "No files on a server", "No ads, no trackers"]) await expect(promise.getByRole("heading", { name: point })).toBeVisible();
  await promise.getByRole("link", { name: "See how to check it yourself" }).click();
  await expect(page).toHaveURL("/privacy/");
  await expect(promise).toBeVisible();
  // In a new tab, so that the chosen files are still here afterwards.
  await openTool(page, "rotate-pdf", ["five.pdf"]);
  const badge = page.getByRole("link", { name: /^Your files never leave your device/ });
  await expect(badge).toBeInViewport();
  const [tab] = await Promise.all([page.context().waitForEvent("page"), badge.click()]);
  await expect(tab).toHaveURL("/privacy/");
  await expect(page.locator(".file-item")).toHaveCount(1);
});

test("the security policy stops data from leaving", async ({ page }) => {
  const response = await page.request.get("/privacy/");
  expect(response.headers()["content-security-policy"]).toContain("connect-src 'self'");
});

test("a file chosen before the page is ready is not forgotten", async ({ page }) => {
  let open = () => {};
  const wait = new Promise<void>((resolve) => { open = resolve; });
  // Only the code of this tool is late, since Playwright waits for the main code by itself.
  const html = await (await page.request.get("/rotate-pdf/")).text();
  const own = [...html.matchAll(/modulepreload"[^>]*href="([^"]+)"/g)].map((match) => match[1]!).find((path) => path.includes("rotate-pdf"))!;
  await page.route(`**${own}`, async (route) => {
    await wait;
    await route.continue();
  });
  await page.goto("/rotate-pdf/", { waitUntil: "commit" });
  await page.locator('input[type="file"]').setInputFiles(fixture("five.pdf"));
  open();
  await expect(page.locator(".file-item")).toHaveCount(1);
  await expect(page.getByText("5 pages", { exact: false }).first()).toBeVisible();
});

test("home page says which tools support the chosen file, and that there are more", async ({ page }) => {
  await page.goto("/");
  await page.locator('input[type="file"]').setInputFiles(fixture("five.pdf"));
  await expect(page.locator(".hero-drop")).toContainText("five.pdf");
  await expect(page.getByRole("heading", { name: "Supported tools for PDF files" })).toBeVisible();
  await expect(page.getByText("More tools are available for other file types")).toBeVisible();
  await expect(page.locator(".tool-grid li")).toHaveCount(26);
  await expect(page.locator(".tool-grid").getByRole("link", { name: "Compress image" })).toHaveCount(0);
  await page.getByRole("button", { name: "Clear files and show all tools" }).click();
  await expect(page.locator(".tool-grid li")).toHaveCount(TOOLS.length);
  await expect(page.locator(".hero-drop")).not.toContainText("five.pdf");
});

test("on a laptop every tool fits the window, with its button in view", async ({ page }) => {
  await needsDrawing(page);
  await page.setViewportSize({ width: 1366, height: 650 });
  for (const { id, run } of [
    { id: "merge-pdf", run: "Merge into one PDF" }, { id: "rearrange-pdf", run: "Save PDF" }, { id: "page-numbers", run: "Add page numbers" },
    { id: "compress-pdf", run: "Compress PDF" }, { id: "pdf-to-images", run: "Convert to images" }, { id: "split-pdf", run: "Split PDF" },
    { id: "fit-size", run: "Make it fit" }, { id: "pdf-details", run: "Save details" }, { id: "repair-pdf", run: "Repair PDF" },
    { id: "pages-per-sheet", run: "Create sheets" }, { id: "collage-maker", run: "Save collage" }, { id: "square-image", run: "Make square" }, { id: "photo-enhancer", run: "Enhance" },
  ]) {
    const files = id === "merge-pdf" ? ["five.pdf", "quarters.jpg", "mixed.pdf"] : id === "collage-maker" ? ["quarters.jpg", "face.png"] : /image$|photo/.test(id) ? ["quarters.jpg"] : ["five.pdf"];
    await openTool(page, id, files);
    if (id === "split-pdf") await page.getByText("One file per page", { exact: true }).click();
    const button = page.getByRole("button", { name: run, exact: true });
    await expect(button, id).toBeInViewport({ ratio: 1 });
    const over = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    expect(await over(), id).toBeLessThanOrEqual(0);
    await button.click();
    await expect(page.locator(".results").getByRole("button", { name: /^Download/ }).last(), id).toBeInViewport({ ratio: 1 });
    expect(await over(), id).toBeLessThanOrEqual(0);
  }
});

test("the choices of a tool fit a laptop without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  for (const id of ["square-image", "photo-editor", "photo-enhancer", "meme-generator", "blur-faces", "watermark-image", "add-border", "crop-image", "image-sizes"]) {
    await openTool(page, id, ["quarters.png"]);
    const hidden = await page.locator(".panel").evaluate((panel) => Math.max(...[panel, ...panel.querySelectorAll("*")]
      .filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.tagName !== "TEXTAREA").map((el) => el.scrollHeight - el.clientHeight), 0));
    expect(hidden, id).toBeLessThanOrEqual(1);
  }
});

test("the page for unknown addresses helps people, and stays out of search engines", async ({ page, request }) => {
  const html = await (await request.get("/404.html")).text();
  expect(html).toContain('<meta name="robots" content="noindex">');
  expect(html).not.toContain('rel="canonical"');
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("404");
  await page.goto("/404.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page does not exist");
  await page.getByRole("link", { name: "See all tools" }).click();
  await expect(page).toHaveURL("/");
});

test("the footer is large on pages without a tool, and one line on tools", async ({ page }) => {
  const footer = page.getByRole("contentinfo");
  for (const path of ["/", "/audio/", "/privacy/", "/terms/", "/licenses/", "/404.html"]) {
    await page.goto(path);
    await expect(footer.getByRole("link", { name: "All 29 PDF tools" }), path).toBeVisible();
    for (const { name, url } of [...PROJECTS.filter(({ show }) => show), BUILT_WITH]) {
      const link = footer.getByRole("link", { name });
      await expect(link, path).toHaveAttribute("href", url);
      expect(await link.getAttribute("rel") ?? "", name).not.toContain("nofollow");
    }
  }
  // Every page to read opens from there, and has the large footer too.
  for (const { name, path } of INFO_PAGES) {
    await footer.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  }
  await page.goto("/disclaimer/");
  await page.locator("main").getByRole("link", { name: "the terms of use" }).click();
  await expect(page).toHaveURL(/\/terms\/#no-guarantee$/);
  await expect(page.getByRole("heading", { name: "No guarantee" })).toBeInViewport();
  await footer.getByRole("link", { name: "Trim audio" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Trim audio");
  await expect(footer.getByRole("link")).toHaveCount(3);
});

test("no cookies are set, and saved options can be cleared", async ({ page }) => {
  const saved = () => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("fr-")).length);
  await page.goto("/cookies/");
  await page.evaluate(() => localStorage.setItem("fr-test", "{}"));
  expect(await saved()).toBe(1);
  await page.getByRole("button", { name: "Clear saved options" }).click();
  await expect(page.getByText("Your saved options are cleared.")).toBeVisible();
  expect(await saved()).toBe(0);
  expect(await page.context().cookies()).toEqual([]);
});

test("business details are only kept when asked, and both ways to delete them work", async ({ page }) => {
  const saved = () => page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  const name = page.getByRole("textbox", { name: "Business name" });
  const keep = page.getByRole("switch", { name: "Remember my details in this browser" });
  const open = async () => {
    await page.goto("/invoice-generator/");
    await page.getByRole("radio", { name: "You", exact: true }).click();
  };
  await open();
  await name.fill("Very Private Traders");
  await expect(keep).not.toBeChecked();
  expect(await saved()).not.toContain("Private");

  await keep.click();
  await expect.poll(saved).toContain("Very Private Traders");
  await open();
  await expect(name).toHaveValue("Very Private Traders");
  await keep.click();
  await expect.poll(saved).not.toContain("Private");

  await keep.click();
  await expect.poll(saved).toContain("Very Private Traders");
  await page.goto("/cookies/");
  await page.getByRole("button", { name: "Clear saved options" }).click();
  await expect(page.getByText("Your saved options are cleared.")).toBeVisible();
  expect(await saved()).not.toContain("Private");
  await open();
  await expect(name).toHaveValue("");
  await expect(keep).not.toBeChecked();
});

test("the pages say who runs the site, and who can see what", async ({ page }) => {
  for (const path of ["/contact/", "/legal/", "/privacy/", "/terms/"]) {
    await page.goto(path);
    await expect(page.locator("main").getByRole("link", { name: OWNER.email }), path).toHaveAttribute("href", `mailto:${OWNER.email}`);
    if (path !== "/contact/") await expect(page.locator("main"), path).toContainText(OWNER.name);
  }
  await page.goto("/privacy/");
  await expect(page.getByRole("heading", { name: "The company that hosts the site" })).toBeVisible();
  // As that page says: other websites are not told where a visitor came from.
  expect((await page.request.get("/privacy/")).headers()["referrer-policy"]).toBe("no-referrer");
});

test("links between the pages to read lead to a page and a part that exist", async ({ page }) => {
  const links = new Set<string>();
  const parts = new Map<string, string[]>();
  for (const { path } of INFO_PAGES) {
    // Each page is loaded completely, since Safari reports an error for one that is left before.
    await page.goto(path, { waitUntil: "networkidle" });
    parts.set(path, await page.evaluate(() => [...document.querySelectorAll("[id]")].map(({ id }) => id)));
    for (const link of await page.locator("main a").evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href))) if (link.startsWith(new URL(page.url()).origin)) links.add(link);
  }
  for (const link of links) {
    const { pathname, hash } = new URL(link);
    if (pathname.endsWith(".txt")) continue; // A file, which has a test of its own below.
    if (!parts.has(pathname)) {
      await page.goto(pathname, { waitUntil: "networkidle" });
      await expect(page.locator("main h1"), link).not.toHaveText("This page does not exist");
      expect(new URL(page.url()).pathname, link).toBe(pathname);
      parts.set(pathname, await page.evaluate(() => [...document.querySelectorAll("[id]")].map(({ id }) => id)));
    }
    if (hash) expect(parts.get(pathname), link).toContain(hash.slice(1));
  }
});

test("the license of LAME opens as a file, with its whole text", async ({ page }) => {
  await page.goto("/licenses/");
  const files = page.locator('main a[href^="/licenses/"]');
  await expect(files).toHaveCount(1);
  const [answer] = await Promise.all([page.waitForResponse(/\.txt$/), files.click()]);
  expect(answer.status()).toBe(200);
  expect(answer.headers()["content-type"]).toContain("text/plain");
  await expect(page).toHaveURL("/licenses/lgpl-2.0.txt");
  await expect(page.locator("body")).toContainText("GNU LIBRARY GENERAL PUBLIC LICENSE");
  await expect(page.locator("body")).toContainText("END OF TERMS AND CONDITIONS");
});
