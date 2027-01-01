import { readFileSync } from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { strFromU8, unzipSync } from "fflate";
import { fixture } from "./fixtures";
import { choose, drag, editAgain, expect, near, needsDrawing, openTool, readPdf, runTool, test, work } from "./helpers";

test.beforeEach(({ page }) => needsDrawing(page));

test.describe("OCR", () => {
  test.slow();
  test("scanned pages can be searched afterwards, and others stay as they are", async ({ page }) => {
    await openTool(page, "ocr-pdf", ["scan.pdf"]);
    const [file] = await runTool(page, "Read the text");
    expect(file!.name).toBe("scan-searchable.pdf");
    const { pages } = await readPdf(file!.data);
    expect(pages[0]!.text.match(/already has enough text/g)).toHaveLength(1);
    for (const { text } of pages.slice(1)) expect(text.replace(/\s+/g, " ")).toContain("The garden house is rented to the tenant for twelve months, starting in March.");
    await expect(page.locator(".results")).toContainText("1 page already had text");
  });

  test("a photo becomes plain text that can be read before it is saved", async ({ page }) => {
    await openTool(page, "ocr-pdf", ["table.jpg"]);
    await page.getByRole("radio", { name: "Plain text" }).check();
    const [file] = await runTool(page, "Read the text");
    expect(file!.name).toBe("table.txt");
    // The paper lies askew on a table, and every word of it has to be right.
    expect(file!.data.toString().replace(/\s+/g, " ").trim()).toBe("Rental agreement The garden house is rented to the tenant for twelve months, starting in March. The monthly payment is 850 dollars.");
    await expect(page.locator(".text-result")).toContainText("Rental agreement");
    await expect(page.getByRole("button", { name: /Continue with/ })).toHaveCount(0);
  });

  test("a second language can be read along", async ({ page }) => {
    await openTool(page, "ocr-pdf", ["table.jpg"]);
    await choose(page, "Second language", "Hindi");
    const [file] = await runTool(page, "Read the text");
    expect((await readPdf(file!.data)).pages[0]!.text).toContain("Rental");
  });
});

test("two versions are compared by words, pages and looks", async ({ page }) => {
  await openTool(page, "compare-pdf", ["older.pdf"]);
  await expect(page.getByText("Add a second PDF")).toBeVisible();
  await openTool(page, "compare-pdf", ["older.pdf", "newer.pdf"]);
  await expect(page.locator(".panel")).toContainText(/3 pages differ: 1 word removed, \d+ added/);
  const sides = page.locator(".two-pages > section");
  await expect(sides.nth(0).locator('[data-kind="removed"]')).toHaveCount(1);
  await expect(sides.nth(1).locator('[data-kind="added"]')).toHaveCount(1);
  await page.getByRole("button", { name: "Next page with changes" }).click();
  await expect(sides.nth(0)).toContainText("This page is new.");
  await page.getByRole("button", { name: "Next page with changes" }).click();
  await expect(sides.nth(0).locator('[data-kind="looks"]')).toHaveCount(1);
  await expect(page.locator('.two-pages [data-kind="added"]')).toHaveCount(0);
  const [report] = await runTool(page, "Save report");
  expect(report!.name).toBe("newer-changes.pdf");
  const { pages } = await readPdf(report!.data);
  expect(pages).toHaveLength(3);
  expect(pages[0]!.text).toContain("older.pdf (1)");
});

test("the same file twice has no differences", async ({ page }) => {
  await openTool(page, "compare-pdf", ["mixed.pdf"]);
  await page.locator('input[type="file"]').first().setInputFiles({ name: "copy.pdf", mimeType: "application/pdf", buffer: readFileSync(fixture("mixed.pdf")) });
  await expect(page.locator(".panel")).toContainText("No differences were found.");
  await expect(page.getByRole("button", { name: "Save report" })).toBeDisabled();
});

test("paper is found in a photo, and becomes a straight white page", async ({ page }) => {
  await openTool(page, "scan-to-pdf", ["table.jpg"]);
  await expect(page.getByRole("button", { name: "Create PDF" })).toBeEnabled();
  await expect(page.getByText("The paper was not found")).toHaveCount(0);
  const [file] = await runTool(page, "Create PDF");
  expect(file!.name).toBe("table-scan.pdf");
  const pdf = await readPdf(file!.data);
  expect(Math.round(pdf.pages[0]!.width)).toBe(595);
  for (const [x, y] of [[0.04, 0.04], [0.96, 0.04], [0.04, 0.96], [0.96, 0.96], [0.5, 0.6]] as const) near(pdf.pixel(0, x, y), [255, 255, 255], 30);
});

test("the corners of the paper can be moved with the keyboard", async ({ page }) => {
  await openTool(page, "scan-to-pdf", ["table.jpg"]);
  const corner = page.getByRole("button", { name: /^Top left corner/ });
  await expect(page.getByRole("button", { name: "Create PDF" })).toBeEnabled();
  const before = (await corner.boundingBox())!;
  await corner.focus();
  await corner.press("ArrowRight");
  expect((await corner.boundingBox())!.x).toBeGreaterThan(before.x);
});

test("a form that was made here can be filled in", async ({ page }) => {
  await openTool(page, "create-pdf-form", ["mixed.pdf"]);
  await expect(page.getByRole("button", { name: "Save the form" })).toBeDisabled();
  await page.getByRole("button", { name: "Add a field" }).click();
  await page.getByLabel("What it asks for").fill("Full name");
  await choose(page, "New field", "Checkbox");
  await page.mouse.click(...(await work(page))(0.5, 0.5));
  await choose(page, "New field", "List of choices");
  await page.getByRole("button", { name: "Add a field" }).click();
  await expect(page.getByRole("button", { name: "Save the form" })).toBeDisabled();
  await page.getByLabel("Choices", { exact: true }).fill("India\nJapan\nIndia");
  const [file] = await runTool(page, "Save the form");
  expect(file!.name).toBe("mixed-form.pdf");
  const form = (await PDFDocument.load(file!.data)).getForm();
  expect(form.getFields().map((field) => field.getName())).toEqual(["Full name", "Checkbox 1", "Choice 1"]);
  expect(form.getDropdown("Choice 1").getOptions()).toEqual(["India", "Japan"]);

  await page.goto("/fill-pdf/");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "made.pdf", mimeType: "application/pdf", buffer: file!.data });
  await page.getByLabel("Full name").fill("Asha Rao");
  const [filled] = await runTool(page, "Save the form");
  expect((await PDFDocument.load(filled!.data)).getForm().getTextField("Full name").getText()).toBe("Asha Rao");
});

test("fields stand where they were put on a page that lies on its side", async ({ page }) => {
  await openTool(page, "create-pdf-form", ["mixed.pdf"]);
  await page.getByRole("button", { name: "Next page" }).click();
  await drag(page, [0.2, 0.3], [0.6, 0.4]);
  const [file] = await runTool(page, "Save the form");
  const { pages, pixel } = await readPdf(file!.data);
  expect(pages).toHaveLength(4);
  const widget = (await PDFDocument.load(file!.data)).getForm().getFields()[0]!.acroField.getWidgets()[0]!.getRectangle();
  // Turned by a quarter: what is wide to look at is high in the file.
  expect(widget.height).toBeGreaterThan(widget.width * 2);
  expect(pixel).toBeDefined();
});

test("tables go from a PDF to Excel and CSV", async ({ page }) => {
  await openTool(page, "pdf-to-excel", ["statement.pdf"]);
  await expect(page.locator(".table-stage")).toContainText("Corner shop, main street");
  const [xlsx] = await runTool(page, "Convert to Excel");
  expect(xlsx!.name).toBe("statement.xlsx");
  await expect(page.getByText("Download it and open it in Excel")).toBeVisible();
  const files = unzipSync(new Uint8Array(xlsx!.data));
  expect(Object.keys(files).filter((name) => name.includes("worksheets/"))).toHaveLength(2);
  expect(strFromU8(files["xl/worksheets/sheet1.xml"]!)).toContain('<c r="D3" s="2"><v>1250</v></c>');

  await editAgain(page);
  await page.getByRole("radio", { name: /CSV/ }).check();
  await page.getByLabel("All pages in one table").check();
  const [csv] = await runTool(page, "Convert to Excel");
  expect(csv!.name).toBe("statement.csv");
  expect(csv!.data.toString().replace("\ufeff", "").split("\r\n")).toEqual([
    "Statement of account for March,,,", "Date,Description,Paid out,Balance", '01/03/2026,Opening balance,,"1,250.00"',
    '04/03/2026,"Corner shop, main street",24.50,"1,225.50"', '09/03/2026,Rent,"1,000.00",225.50', "0042,'=1+1,(12),-7", "Thank you",
  ]);
});
