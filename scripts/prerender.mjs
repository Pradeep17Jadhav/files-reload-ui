/** Turns the built app into one HTML file per page, then checks what is about to be published. */
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { HEADERS } from "./headers.mjs";

const { PAGES, render } = await import("../dist-ssr/entry-server.js");
const template = readFileSync("dist/index.html", "utf8");
const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

const sourceOf = (path) => {
  const id = path.replaceAll("/", "");
  const page = { "": "Home", privacy: "Privacy", terms: "Terms", licenses: "Licenses", 404: "NotFound" }[id];
  return page ? `src/app/${page}.tsx` : `src/tools/${id}/index.tsx`;
};
/** Every script a page needs, so that the browser asks for all of them at once. */
function chunksOf(key, seen = new Set()) {
  const chunk = manifest[key];
  if (!chunk || seen.has(key)) return seen;
  seen.add(key);
  for (const other of chunk.imports ?? []) chunksOf(other, seen);
  return seen;
}
const entry = chunksOf("index.html");

const sizes = [];
for (const { path, title, description } of [...PAGES, { path: "/404/", title: "", description: "" }]) {
  const page = await render(path);
  const own = [...chunksOf(sourceOf(path))].filter((key) => !entry.has(key));
  const head = [
    `<title>${escape(title || page.title)}</title>`,
    `<meta name="description" content="${escape(description || page.description)}">`,
    ...own.map((key) => `<link rel="modulepreload" crossorigin href="/${manifest[key].file}">`),
    ...own.flatMap((key) => manifest[key].css ?? []).map((file) => `<link rel="stylesheet" crossorigin href="/${file}">`),
  ].join("\n    ");
  const html = template.replace(/<title>.*?<\/title>/, () => head).replace('<div id="root"></div>', () => `<div id="root">${page.html}</div>`);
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
rmSync("dist/.vite", { recursive: true });
rmSync("dist-ssr", { recursive: true });

const files = readdirSync("dist", { recursive: true }).map((name) => join("dist", name)).filter((name) => statSync(name).isFile());
const problems = [];
for (const file of files) {
  if (file.endsWith(".map")) problems.push(`${file} is a source map`);
  if (statSync(file).size > 25 * 1024 * 1024) problems.push(`${file} is over the 25 MiB limit of the host`);
  if (/\.(js|css)$/.test(file) && /[#@] ?sourceMappingURL=/.test(readFileSync(file, "utf8"))) problems.push(`${file} points to a source map`);
}
// Its license asks for a file of its own that is the same as the original.
const libheif = files.find((file) => /libheif-bundle-[^/\\]*\.mjs$/.test(file));
if (!libheif || !readFileSync(libheif).equals(readFileSync("node_modules/libheif-js/libheif-wasm/libheif-bundle.mjs"))) {
  problems.push("libheif is not a separate, unchanged file");
}
const home = sizes.find(({ path }) => path === "/");
const kb = (bytes) => `${(bytes / 1000).toFixed(1)} KB`;
const largest = sizes.reduce((a, b) => (b.extra > a.extra && b.path !== "/licenses/" ? b : a), { extra: 0 });
if (home.base + home.extra > 200_000) problems.push(`the home page has ${kb(home.base + home.extra)} of JavaScript, over 200 KB`);
if (largest.extra > 100_000) problems.push(`${largest.path} adds ${kb(largest.extra)} of JavaScript, over 100 KB`);
console.log(`${sizes.length} pages. Home page JavaScript: ${kb(home.base + home.extra)}. Largest tool page adds ${kb(largest.extra)} (${largest.path}).`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
