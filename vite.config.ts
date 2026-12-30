import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { HEADERS } from "./scripts/headers.mjs";

interface Manifest {
  name: string;
  version: string;
  license?: string;
  dependencies?: Record<string, string>;
  repository?: string | { url: string };
  homepage?: string;
}

/** LGPL packages the owner approved. Each must stay a separate, unchanged file in the build: see src/engines/image/heic.ts. */
const APPROVED = ["libheif-js"];

/** `virtual:licenses`: every package that is part of the site, with its license text, read from what is installed. */
function licenses(): Plugin {
  const id = "virtual:licenses";
  const collect = () => {
    const found = new Map<string, unknown>();
    const visit = (name: string) => {
      if (found.has(name)) return;
      const folder = join("node_modules", name);
      const manifest = JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) as Manifest;
      if (!APPROVED.includes(name) && /\b(A?GPL|LGPL|MPL|CC-BY-NC)/i.test(manifest.license ?? "GPL")) {
        throw new Error(`${name} has the license "${manifest.license}", which is not allowed here. See docs/decisions.md.`);
      }
      const isText = (entry: string) => /^(licen[sc]e|copying|notice)/i.test(entry);
      const files = readdirSync(folder).filter(isText);
      if (name === "libheif-js") files.push("libheif-wasm/LICENSE"); // The LGPL builds on the GPL, whose text is in here.
      const url = typeof manifest.repository === "string" ? manifest.repository : manifest.repository?.url;
      found.set(name, {
        name,
        version: manifest.version,
        license: manifest.license,
        url: (manifest.homepage ?? url ?? "").replace(/^git\+/, "").replace(/\.git$/, ""),
        text: files.map((file) => readFileSync(join(folder, file), "utf8").trim()).join("\n\n----------\n\n"),
      });
      Object.keys(manifest.dependencies ?? {}).forEach(visit);
    };
    const own = JSON.parse(readFileSync("package.json", "utf8")) as Manifest;
    Object.keys(own.dependencies ?? {}).forEach(visit);
    return [...found.values()];
  };
  return {
    name: "licenses",
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load: (source) => (source === `\0${id}` ? `export default ${JSON.stringify(collect())}` : undefined),
  };
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), licenses()],
  worker: { format: "es" },
  optimizeDeps: {
    // These find their WASM next to their own file, which pre-bundling would move.
    exclude: ["@jsquash/avif", "@jsquash/jpeg", "@jsquash/jxl", "@jsquash/oxipng", "@jsquash/resize", "@jsquash/webp", "@embedpdf/pdfium", "libheif-js"],
    include: ["@neslinesli93/qpdf-wasm", "utif2", "gifenc", "@cantoo/pdf-lib", "fflate", "client-zip"],
  },
  build: {
    target: "es2022",
    sourcemap: false,
    assetsInlineLimit: 0,
    manifest: !isSsrBuild,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 1500,
  },
  preview: { headers: HEADERS },
  test: { include: ["tests/unit/**/*.test.ts"] },
}));
