# FilesReload

PDF and image tools that run wholly in the browser. Files are never uploaded.

| Command | What it does |
| --- | --- |
| `npm install` | Gets everything, once |
| `npm run dev` | Starts the site for development |
| `npm run build` | Checks the types, builds into `dist/`, writes one HTML file for each page, and stops if a rule is broken (source maps, too much JavaScript, a license that is not allowed) |
| `npm run preview` | Shows the build on http://localhost:4173, with the security headers |
| `npm test` | Quick tests of the small building blocks |
| `npm run e2e` | Every tool in Chromium, Firefox and WebKit. Build first. Needs `npx playwright install` once |

## Where things are

- `src/tools/registry.tsx` lists all tools. The home page, search, menus and "Continue with another tool" come from it.
- `src/tools/<name>/` is the page of one tool. It is mostly its options.
- `src/components/workspace/` is what every tool page shares: files, progress, cancel, results. `ImageTool`, `PdfTool` and
  `JoinTool` build on it, and a tool is made from one of them.
- `src/lib/` has the small helpers without any screen: names, sizes, page numbers, lists.
- `src/engines/` does the real work, inside workers (`src/workers/`), so the page never freezes.
- `src/text/en.ts` has all the text, for a later translation.
- `scripts/headers.mjs` has the security headers. The build writes them to `dist/_headers`, which Cloudflare reads.
- `docs/decisions.md` says why things are the way they are, and what has not been tested.

**Adding a tool:** see `docs/adding-a-tool.md`.

## Hosting

Upload `dist/` as static files. The headers in `dist/_headers` must be sent with **every** file, because workers get their
security policy from their own file. A host that ignores `_headers` needs the same headers set in its own way.
