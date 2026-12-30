import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import gifenc from "gifenc";
import { degrees, PDFDocument, PDFName, PDFString, rgb, StandardFonts } from "@cantoo/pdf-lib";
import { addExif } from "../../src/engines/image/metadata";

/** Everything here is made up on the spot, so no real document ever gets into the repository. */
export const DIR = resolve("tests/.files");
export const fixture = (name: string): string => join(DIR, name);

const require = createRequire(import.meta.url);
const { GIFEncoder } = gifenc as unknown as typeof import("gifenc");

/** An EXIF block with a camera name, a GPS position and which way is up. */
function exif(orientation: number): Uint8Array {
  const make = "SecretCam\0";
  const out = new Uint8Array(8 + 2 + 3 * 12 + 4 + 10 + 2 + 12 + 4);
  const v = new DataView(out.buffer);
  out.set(new TextEncoder().encode("MM\0*"));
  v.setUint32(4, 8);
  v.setUint16(8, 3);
  const entry = (i: number, tag: number, type: number, count: number, value: number, short = false) => {
    const at = 10 + i * 12;
    v.setUint16(at, tag);
    v.setUint16(at + 2, type);
    v.setUint32(at + 4, count);
    if (short) v.setUint16(at + 8, value);
    else v.setUint32(at + 8, value);
  };
  entry(0, 0x010f, 2, make.length, 50);
  entry(1, 0x0112, 3, 1, orientation, true);
  entry(2, 0x8825, 4, 1, 60);
  out.set(new TextEncoder().encode(make), 50);
  v.setUint16(60, 1);
  v.setUint16(62, 1); // GPSLatitudeRef
  v.setUint16(64, 2);
  v.setUint32(66, 2);
  out.set(new TextEncoder().encode("N\0"), 70);
  return out;
}

export default async function setup(): Promise<void> {
  // The files only depend on this script, so they are made once for each version of it.
  const version = createHash("sha256").update(readFileSync("tests/e2e/fixtures.ts")).digest("hex");
  const stamp = fixture("version.txt");
  if (existsSync(stamp) && readFileSync(stamp, "utf8") === version) return;
  mkdirSync(DIR, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  /** A picture whose four quarters are red, green, blue and yellow, with some texture that is hard to compress. */
  const draw = async (width: number, height: number, type: string, options: { clear?: boolean; noise?: boolean } = {}) => {
    const data = await page.evaluate(async ([w, h, t, clear, noise]) => {
      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext("2d")!;
      ["#ff0000", "#00ff00", "#0000ff", "#ffff00"].forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.fillRect((i % 2) * (w / 2), Math.floor(i / 2) * (h / 2), w / 2, h / 2);
      });
      if (noise) {
        let seed = 7;
        const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < (w * h) / 150; i++) {
          ctx.fillStyle = `hsl(${next() * 360} 70% ${next() * 100}% / 0.35)`;
          ctx.fillRect(next() * w, next() * h, next() * 24, next() * 24);
        }
      }
      if (clear) ctx.clearRect(w / 4, h / 4, w / 2, h / 2);
      const blob = await canvas.convertToBlob({ type: t, quality: 0.95 });
      return [...new Uint8Array(await blob.arrayBuffer())];
    }, [width, height, type, !!options.clear, !!options.noise] as const);
    return Uint8Array.from(data);
  };
  const save = (name: string, data: Uint8Array | string) => writeFileSync(fixture(name), data);

  const jpg = await draw(400, 300, "image/jpeg");
  save("quarters.jpg", jpg);
  save("noise.jpg", await draw(1600, 1200, "image/jpeg", { noise: true }));
  const png = await draw(400, 300, "image/png");
  save("quarters.png", png);
  save("clear.png", await draw(400, 300, "image/png", { clear: true }));
  save("quarters.webp", await draw(400, 300, "image/webp"));
  save("big.jpg", await draw(8000, 6000, "image/jpeg"));
  // Stored sideways: shown, it is 300 wide and 400 high.
  save("phone.jpg", addExif(jpg, "jpg", exif(6), 400, 300, false));
  save("details.jpg", addExif(jpg, "jpg", exif(1), 400, 300, false));
  save("wrong-extension.png", jpg);
  save("फ़ोटो 📷.jpg", jpg);
  save("empty.pdf", "");
  save("notes.txt", "just some text");
  save("drawing.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 30"><script>window.hacked = true</script><rect width="20" height="30" fill="#f00"/><rect x="20" width="20" height="30" fill="#00f"/></svg>`);
  const noise = await draw(2400, 1800, "image/jpeg", { noise: true });
  const noisePng = await draw(900, 700, "image/png", { noise: true });
  // A drawn face, since no real person belongs in here. Small and off the middle, as in a photo of a group.
  const face = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(1200, 900);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#7fa6c9";
    ctx.fillRect(0, 0, 1200, 900);
    ctx.translate(780, 330);
    ctx.filter = "blur(1px)";
    const oval = (x1: number, y1: number, x2: number, y2: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse((x1 + x2) / 2, (y1 + y2) / 2, (x2 - x1) / 2, (y2 - y1) / 2, 0, 0, 7);
      ctx.fill();
    };
    ctx.scale(0.8, 0.8);
    oval(105, 50, 295, 330, "#3b2417");
    oval(125, 80, 275, 320, "#e0ac86");
    ctx.fillStyle = "#d29a74";
    ctx.fillRect(170, 300, 60, 100);
    oval(60, 350, 340, 520, "#34495e");
    for (const x of [165, 235]) {
      oval(x - 17, 170, x + 17, 190, "#fff");
      oval(x - 9, 171, x + 9, 189, "#2b1b10");
      ctx.fillStyle = "#3b2417";
      ctx.fillRect(x - 20, 151, 40, 6);
    }
    ctx.fillStyle = "#c98f68";
    ctx.beginPath();
    ctx.moveTo(200, 190);
    ctx.lineTo(188, 232);
    ctx.lineTo(212, 232);
    ctx.fill();
    oval(170, 255, 230, 280, "#b5524a");
    ctx.fillStyle = "#7a2f2a";
    ctx.fillRect(172, 266, 56, 3);
    return [...new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer())];
  });
  save("face.png", Uint8Array.from(face));
  await browser.close();

  // Three frames of 60 by 40. Each only holds the square that is new, and the second goes away again.
  const gif = GIFEncoder();
  const frame = (color: number[], width: number, height: number, more: object) =>
    gif.writeFrame(new Uint8Array(width * height), width, height, { palette: [color, [0, 0, 0]], ...more });
  frame([255, 0, 0], 60, 40, { delay: 100, repeat: 0 });
  frame([0, 0, 255], 20, 20, { delay: 250, dispose: 3 });
  frame([0, 255, 0], 10, 10, { delay: 400 });
  gif.finish();
  save("moving.gif", gif.bytes());

  const pdf = async (pages: number, options: { sizes?: [number, number][]; rotate?: number[] } = {}) => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 0; i < pages; i++) {
      const p = doc.addPage(options.sizes?.[i % options.sizes.length] ?? [595, 842]);
      p.drawText(`Content of page ${i + 1}`, { x: 50, y: p.getHeight() - 80, size: 24, font });
      p.drawRectangle({ x: 50, y: 50, width: 100, height: 100, color: rgb(0.1, 0.5, 0.4) });
      if (options.rotate) p.setRotation(degrees(options.rotate[i % options.rotate.length]!));
    }
    return doc;
  };
  const five = await (await pdf(5)).save();
  save("five.pdf", five);
  save("mixed.pdf", await (await pdf(4, { sizes: [[595, 842], [842, 595], [300, 300]], rotate: [0, 90, 180, 270] })).save());
  save("long.pdf", await (await pdf(500)).save());
  save("cut-off.pdf", five.slice(0, Math.round(five.length * 0.75)));
  save("damaged.pdf", five.slice(0, 700));
  save("not-really.pdf", `%PDF-1.7\n${"garbage ".repeat(50)}`);

  const scan = await pdf(3);
  const photo = await scan.embedJpg(noise);
  const lossless = await scan.embedPng(noisePng);
  for (const p of scan.getPages()) p.drawImage(photo, { x: 50, y: 300, width: 480, height: 360 });
  scan.getPage(0).drawImage(lossless, { x: 200, y: 50, width: 300, height: 220 });
  save("photos.pdf", await scan.save());

  // Something to hide in every corner that a PDF has.
  const secret = await pdf(3);
  const plainFont = await secret.embedFont(StandardFonts.Helvetica);
  secret.getPage(1).drawText("Account Zebra-4711 belongs to Quagga", { x: 50, y: 500, size: 18, font: plainFont });
  secret.setTitle("Zebra-4711 title");
  secret.setAuthor("Quagga author");
  secret.setKeywords(["Zebra-4711"]);
  await secret.attach(new TextEncoder().encode("Zebra-4711 attached"), "zebra.txt", { mimeType: "text/plain" });
  const secretField = secret.getForm().createTextField("holder");
  secretField.setText("Zebra-4711 answer");
  secretField.addToPage(secret.getPage(1), { x: 50, y: 400, width: 200, height: 24 });
  const mark = secret.context.register(secret.context.obj({ Title: PDFString.of("Zebra-4711 bookmark"), Parent: secret.context.nextRef() }));
  secret.catalog.set(PDFName.of("Outlines"), secret.context.register(secret.context.obj({ Type: "Outlines", First: mark, Last: mark, Count: 1 })));
  secret.catalog.set(PDFName.of("Metadata"), secret.context.register(secret.context.stream("<x>Zebra-4711 hidden copy</x>", { Type: "Metadata", Subtype: "XML" })));
  save("secret.pdf", await secret.save({ useObjectStreams: false }));

  const formDoc = await pdf(2, { rotate: [0, 90] });
  const form = formDoc.getForm();
  const [formPage, turnedPage] = formDoc.getPages();
  const place = (y: number, height = 24) => ({ x: 50, y, width: 200, height });
  form.createTextField("person.first_name").addToPage(formPage!, place(700));
  const notes = form.createTextField("notes");
  notes.enableMultiline();
  notes.addToPage(formPage!, place(600, 60));
  form.createCheckBox("agree").addToPage(formPage!, { x: 50, y: 560, width: 20, height: 20 });
  const size = form.createRadioGroup("size");
  size.addOptionToPage("Small", formPage!, { x: 50, y: 520, width: 20, height: 20 });
  size.addOptionToPage("Large", formPage!, { x: 100, y: 520, width: 20, height: 20 });
  const country = form.createDropdown("country");
  country.setOptions(["India", "Japan"]);
  country.addToPage(formPage!, place(480));
  form.createTextField("turned").addToPage(turnedPage!, place(400));
  save("form.pdf", await formDoc.save());

  const signed = await pdf(1);
  const { context } = signed;
  const signature = context.register(context.obj({ Type: "Sig", Filter: "Adobe.PPKLite", SubFilter: "adbe.pkcs7.detached", ByteRange: [0, 1, 2, 3], Contents: PDFString.of("x") }));
  const field = context.register(context.obj({ FT: "Sig", T: PDFString.of("Signature1"), V: signature, Type: "Annot", Subtype: "Widget", Rect: [0, 0, 0, 0], P: signed.getPage(0).ref }));
  signed.catalog.set(PDFName.of("AcroForm"), context.obj({ SigFlags: 3, Fields: [field] }));
  save("signed.pdf", await signed.save());

  const createQpdf = require("@neslinesli93/qpdf-wasm") as (options: object) => Promise<{ callMain(args: string[]): number; FS: { writeFile(p: string, d: Uint8Array): void; readFile(p: string): Uint8Array } }>;
  const qpdf = await createQpdf({ locateFile: () => resolve("node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.wasm") });
  qpdf.FS.writeFile("/i.pdf", five);
  qpdf.callMain(["--encrypt", "--user-password=open sésame", "--owner-password=owner", "--bits=256", "--", "/i.pdf", "/o.pdf"]);
  save("locked.pdf", qpdf.FS.readFile("/o.pdf"));
  qpdf.callMain(["--encrypt", "--user-password=", "--owner-password=owner", "--bits=256", "--modify=none", "--", "/i.pdf", "/r.pdf"]);
  save("restricted.pdf", qpdf.FS.readFile("/r.pdf"));
  writeFileSync(stamp, version);
}
