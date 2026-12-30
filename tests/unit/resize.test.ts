import { degrees, PDFArray, PDFDocument, PDFName } from "@cantoo/pdf-lib";
import { expect, test } from "vitest";
import { resizePages } from "../../src/engines/pdf/draw";
import { picturePage, toPoints, toUnit } from "../../src/lib/pageSize";

test("a page gets its new size, and its links move along", async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([200, 400]);
  page.setCropBox(50, 100, 100, 200);
  page.setRotation(degrees(90));
  const link = doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [60, 110, 80, 130] }));
  page.node.set(PDFName.of("Annots"), doc.context.obj([link]));
  const file = new Blob([new Uint8Array(await doc.save())]);
  // Seen, the page is 200 wide and 100 high. It becomes twice that, with room above and below.
  const out = (await PDFDocument.load(await (await resizePages(file, [{ page: 0, width: 400, height: 300 }])).arrayBuffer())).getPage(0);
  expect(out.getCropBox()).toEqual({ x: 0, y: 0, width: 300, height: 400 });
  const rect = (out.node.Annots()!.lookup(0) as never as { lookup(name: PDFName): PDFArray }).lookup(PDFName.of("Rect"));
  expect(rect.asArray().map((n) => Number(n.toString()))).toEqual([70, 20, 110, 60]);
});

test("a huge picture gets a page of paper, and units go both ways", () => {
  const layout = { orientation: "auto", margin: 0, fit: "contain" } as const;
  expect(picturePage(8000, 6000, { ...layout, paper: "a4" })).toEqual({ width: 841.89, height: 595.28 });
  expect(picturePage(8000, 6000, { ...layout, paper: "image" })).toEqual({ width: 6000, height: 4500 });
  expect(picturePage(600, 800, { ...layout, paper: "a4", custom: { width: 500, height: 300 } })).toEqual({ width: 300, height: 500 });
  expect(toUnit(595.28, "mm")).toBe(210);
  expect(toUnit(toPoints(8.5, "in"), "in")).toBe(8.5);
});
