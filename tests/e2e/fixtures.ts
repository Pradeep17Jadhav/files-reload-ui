import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { writePsdUint8Array } from "ag-psd";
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

/** A tone of some seconds as a WAV file, with silence in the middle. In stereo, the right side is quieter. */
export function wav(seconds: number, channels = 1, rate = 44100): Buffer {
  const count = seconds * rate;
  const frame = channels * 2;
  const file = Buffer.alloc(44 + count * frame);
  file.write("RIFF", 0); file.writeUInt32LE(36 + count * frame, 4); file.write("WAVEfmt ", 8); file.writeUInt32LE(16, 16); file.writeUInt16LE(1, 20); file.writeUInt16LE(channels, 22);
  file.writeUInt32LE(rate, 24); file.writeUInt32LE(rate * frame, 28); file.writeUInt16LE(frame, 32); file.writeUInt16LE(16, 34); file.write("data", 36); file.writeUInt32LE(count * frame, 40);
  for (let i = 0; i < count; i++) {
    const t = i / rate;
    const level = t > seconds * 0.4 && t < seconds * 0.6 ? 0 : Math.sin(2 * Math.PI * 440 * t) * 12000;
    for (let c = 0; c < channels; c++) file.writeInt16LE(Math.round(level / (c + 1)), 44 + i * frame + c * 2);
  }
  return file;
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
  // A Photoshop file: red on the left, blue on the right. And a RAW file the way cameras build one: a small picture, a large one, and data.
  const flat = { width: 40, height: 30, data: Uint8ClampedArray.from({ length: 40 * 30 * 4 }, (_, i) => (i % 4 === 3 || (i % 4 === 0) === (Math.floor(i / 4) % 40 < 20) && i % 4 !== 1 ? 255 : 0)) };
  save("layers.psd", writePsdUint8Array({ width: 40, height: 30, imageData: flat }));
  const small = await draw(160, 120, "image/jpeg");
  const rawHead = exif(6); // Lies on its side, which only the RAW file says.
  rawHead.set([0x4d, 0x4d, 0, 0x2a]);
  save("camera.nef", Buffer.concat([rawHead, small, Buffer.alloc(3000, 0x5a), jpg, Buffer.alloc(9000, 0xa5)]));
  save("no-preview.dng", Buffer.concat([rawHead, Buffer.alloc(9000, 0xa5)]));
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
  /** A sheet of paper with some lines on it: alone, as a scanner sees it, or lying on a table a little askew. */
  const drawPaper = async (onTable: boolean) => Uint8Array.from(await page.evaluate(async (table) => {
    const canvas = new OffscreenCanvas(1240, 1754);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#6b4a2f";
    ctx.fillRect(0, 0, 1240, 1754);
    if (table) ctx.setTransform(0.8, 0.07, -0.06, 0.8, 170, 100);
    ctx.fillStyle = "#f1eee6";
    ctx.fillRect(0, 0, 1240, 1754);
    ctx.fillStyle = "#222";
    ctx.font = "bold 72px Arial, sans-serif";
    ctx.fillText("Rental agreement", 140, 220);
    ctx.font = "40px Arial, sans-serif";
    ["The garden house is rented to the tenant", "for twelve months, starting in March.", "The monthly payment is 850 dollars."].forEach((line, i) => ctx.fillText(line, 140, 340 + i * 70));
    return [...new Uint8Array(await (await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 })).arrayBuffer())];
  }, onTable));
  const scanned = await drawPaper(false);
  save("table.jpg", await drawPaper(true));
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

  // A page with real text, then the same scan upright and stored sideways.
  const scans = await pdf(1);
  const typed = await scans.embedFont(StandardFonts.Helvetica);
  scans.getPage(0).drawText("This page already has enough text of its own to be left alone.", { x: 50, y: 600, size: 14, font: typed });
  const sheet = await scans.embedJpg(scanned);
  scans.addPage([595, 842]).drawImage(sheet, { x: 0, y: 0, width: 595, height: 842 });
  const turned = scans.addPage([842, 595]);
  turned.drawImage(sheet, { x: 842, y: 0, width: 595, height: 842, rotate: degrees(90) });
  turned.setRotation(degrees(90));
  save("scan.pdf", await scans.save());

  // A statement with a heading, columns to the left and to the right, an empty cell, and a page without a table.
  const statement = await PDFDocument.create();
  const [regular, right] = [await statement.embedFont(StandardFonts.Helvetica), 520];
  const listed = statement.addPage([595, 842]);
  listed.drawText("Statement of account for March", { x: 50, y: 780, size: 18, font: regular });
  [["Date", "Description", "Paid out", "Balance"], ["01/03/2026", "Opening balance", "", "1,250.00"], ["04/03/2026", "Corner shop, main street", "24.50", "1,225.50"], ["09/03/2026", "Rent", "1,000.00", "225.50"], ["0042", "=1+1", "(12)", "-7"]].forEach((row, i) => {
    const y = 740 - i * 22;
    listed.drawText(row[0]!, { x: 50, y, size: 11, font: regular });
    listed.drawText(row[1]!, { x: 140, y, size: 11, font: regular });
    listed.drawText(row[2]!, { x: 420 - regular.widthOfTextAtSize(row[2]!, 11), y, size: 11, font: regular });
    listed.drawText(row[3]!, { x: right - regular.widthOfTextAtSize(row[3]!, 11), y, size: 11, font: regular });
  });
  statement.addPage([595, 842]).drawText("Thank you", { x: 50, y: 780, size: 18, font: regular });
  save("statement.pdf", await statement.save());

  /** Two versions of a contract. The newer one has other words, a page more, and a square of another color. */
  const contract = async (newer: boolean) => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const sheets = [
      ["The tenant pays the rent on the first day of each month.", `The rent is ${newer ? "1250" : "1000"} dollars and includes water.`, "Pets are allowed in the garden but not in the house."],
      ...(newer ? [["Parking was added later and gives one place to the tenant.", "Guests may use the street in front of the building.", "Bicycles belong in the cellar near the back door."]] : []),
      ["Either side can end this agreement with three months notice.", "Repairs are done by the owner within two weeks.", "Small repairs below fifty dollars are done by the tenant."],
    ];
    sheets.forEach((lines, i) => {
      const p = doc.addPage([595, 842]);
      lines.forEach((line, row) => p.drawText(line, { x: 50, y: 740 - row * 30, size: 14, font }));
      const changed = newer && i === sheets.length - 1;
      p.drawRectangle({ x: 400, y: 100, width: 100, height: 100, color: changed ? rgb(0.8, 0.1, 0.1) : rgb(0.1, 0.5, 0.4) });
    });
    return doc.save();
  };
  save("older.pdf", await contract(false));
  save("newer.pdf", await contract(true));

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
  save("tone.wav", wav(5));
  writeFileSync(stamp, version);
}
