/** Turns the built app into one HTML file per page, then checks what is about to be published. */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { HEADERS } from "./headers.mjs";
import { dropUnusedStyles } from "./unusedStyles.mjs";

const { PAGES, render, SITE } = await import("../dist-ssr/entry-server.js");
const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const assets = readdirSync("dist/assets");
const styles = assets.filter((name) => /^index-.*\.css$/.test(name));
if (styles.length !== 1) throw new Error("There is not exactly one main style sheet");
const css = dropUnusedStyles(readFileSync(`dist/assets/${styles[0]}`, "utf8"), assets.filter((name) => name.endsWith(".js")).map((name) => readFileSync(`dist/assets/${name}`, "utf8")).join("\n"));
// Browsers keep a file for a year by its name, so another content needs another one.
const cssName = `index-${createHash("sha256").update(css).digest("base64url").slice(0, 8)}.css`;
rmSync(`dist/assets/${styles[0]}`);
writeFileSync(`dist/assets/${cssName}`, css);
const template = readFileSync("dist/index.html", "utf8").replace(styles[0], cssName);
if (!template.includes(cssName)) throw new Error("The page does not ask for the style sheet");
const site = (process.env.SITE_ADDRESS || SITE).replace(/\/+$/, "");
if (site && !/^https:\/\/[^/\s]+$/.test(site)) throw new Error(`"${site}" is not an address like https://example.com`);
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

/** Every script a page needs, so that the browser asks for all of them at once. */
function chunksOf(key, seen = new Set()) {
  const chunk = manifest[key];
  if (!chunk || seen.has(key)) return seen;
  seen.add(key);
  for (const other of chunk.imports ?? []) chunksOf(other, seen);
  return seen;
}
const entry = chunksOf("index.html");

/** What `headOf` asks for, as HTML. */
const write = ([name, attributes, text]) =>
  `<${name}${Object.entries(attributes).map(([key, value]) => ` ${key}="${escape(value)}"`).join("")}>${name === "script" ? `${text}</script>` : ""}`;
const GUIDE = "src/app/ToolGuide.tsx";

const sizes = [];
for (const { path, source } of PAGES) {
  const { body, title, description, tags } = await render(path, site);
  const words = source.replace(/index\.tsx$/, "guide.ts");
  const needed = [source, ...(words !== source && manifest[words] ? [words, GUIDE] : [])];
  const own = [...needed.reduce((seen, key) => chunksOf(key, seen), new Set())].filter((key) => !entry.has(key));
  const head = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    ...tags.map(write),
    ...own.map((key) => `<link rel="modulepreload" crossorigin href="/${manifest[key].file}">`),
    ...own.flatMap((key) => manifest[key].css ?? []).map((file) => `<link rel="stylesheet" crossorigin href="/${file}">`),
  ].join("\n    ");
  const html = template.replace(/<title>.*?<\/title>/, () => head).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
  const file = path === "/404/" ? "dist/404.html" : join("dist", path, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  const zipped = (keys) => keys.reduce((sum, key) => sum + gzipSync(readFileSync(join("dist", manifest[key].file))).length, 0);
  sizes.push({ path, extra: zipped(own), base: zipped([...entry]) });
}

writeFileSync("dist/_headers", [
  "/*", ...Object.entries(HEADERS).map(([name, value]) => `  ${name}: ${value}`), "",
  "/assets/*", "  Cache-Control: public, max-age=31536000, immutable", "",
].join("\n"));
// Without an address there is nothing to list: a sitemap needs whole ones.
if (site) {
  const urls = PAGES.filter(({ path }) => path !== "/404/").map(({ path }) => `  <url><loc>${escape(site + path)}</loc></url>`);
  writeFileSync("dist/sitemap.xml", ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, "</urlset>", ""].join("\n"));
  writeFileSync("dist/robots.txt", `${readFileSync("dist/robots.txt", "utf8").trimEnd()}\n\nSitemap: ${site}/sitemap.xml\n`);
} else console.warn("No sitemap and no official addresses: set SITE in src/app/owner.ts to the address of the site.");
rmSync("dist/.vite", { recursive: true });
rmSync("dist-ssr", { recursive: true });

const files = readdirSync("dist", { recursive: true }).map((name) => join("dist", name)).filter((name) => statSync(name).isFile());
const problems = [];
for (const file of files) {
  if (file.endsWith(".map")) problems.push(`${file} is a source map`);
  // The most that Cloudflare Pages takes, so that the site can move to another host at any time.
  if (statSync(file).size > 25 * 1024 * 1024) problems.push(`${file} is over the limit of 25 MiB for a file`);
  if (/\.(js|css)$/.test(file) && /[#@] ?sourceMappingURL=/.test(readFileSync(file, "utf8"))) problems.push(`${file} points to a source map`);
}
// Their licenses ask for a file of their own that is the same as the original.
const libheif = files.find((file) => /libheif-bundle-[^/\\]*\.mjs$/.test(file));
if (!libheif || !readFileSync(libheif).equals(readFileSync("node_modules/libheif-js/libheif-wasm/libheif-bundle.mjs"))) {
  problems.push("libheif is not a separate, unchanged file");
}
const lame = files.find((file) => /[/\\]mp3-[^/\\]*\.wasm$/.test(file));
if (!lame || !readFileSync(lame).equals(readFileSync("node_modules/wasm-media-encoders/wasm/mp3.wasm"))) problems.push("LAME is not a separate, unchanged file");
// Nobody else notices when a new engine is missing on the page with the licenses: npm only knows the license of the package around it.
const CREDITED = /^(pdfium|qpdf|mozjpeg|webp|avif|jxl|squoosh_(oxipng|resize)|squooshhqx|jsquash_magic_kernel|tesseract-core|ort-wasm|zxing|ogg|mp3|libheif-bundle|u2netp|blaze_face)/;
for (const name of files.map((file) => basename(file))) {
  if (/\.(wasm|mjs|onnx|tflite)$/.test(name) && !CREDITED.test(name)) problems.push(`${name} is a new engine. Credit it in src/app/engineLicenses.ts, then add it here`);
}
const home = sizes.find(({ path }) => path === "/");
const kb = (bytes) => `${(bytes / 1000).toFixed(1)} KB`;
const largest = sizes.reduce((a, b) => (b.extra > a.extra && b.path !== "/licenses/" ? b : a), { extra: 0 });
// Everybody loads these, whatever tool they came for. A tool, its texts and every library belong to the pages that use them.
if (home.base + home.extra > 180_000) problems.push(`the home page has ${kb(home.base + home.extra)} of JavaScript, over 180 KB`);
const styleSize = gzipSync(css).length;
if (styleSize > 70_000) problems.push(`the styles have ${kb(styleSize)}, over 70 KB`);
for (const key of entry) {
  const { src = "", name = "" } = manifest[key];
  if (/^src\/(tools\/[^/]+\/|engines|workers)/.test(src) || name === "tools") problems.push(`every page loads ${src || name}, which only some tools need`);
}
if (largest.extra > 100_000) problems.push(`${largest.path} adds ${kb(largest.extra)} of JavaScript, over 100 KB`);
console.log(`${sizes.length} pages. Home page JavaScript: ${kb(home.base + home.extra)}. Styles: ${kb(styleSize)}. Largest tool page adds ${kb(largest.extra)} (${largest.path}).`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
