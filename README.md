# FilesReload

**PDF, image, audio, video and code tools. Your files never leave your device.**

There are 84 tools: 29 for PDF, 24 for images, 18 for audio, 4 for video, and 9 for text and code. All work happens in the browser. There is no upload, no account,
no tracking, and no server that receives or stores files. The browser tests fail on any request that is not a plain GET to the site itself, and a Content Security
Policy blocks connections to every other address.

| Command | What it does |
| --- | --- |
| `npm install` | Gets everything, once |
| `npm run dev` | Starts the site for development |
| `npm run typecheck` | Only checks the types |
| `npm run build` | Checks the types, builds into `dist/`, writes one HTML file for each page, and stops if a rule is broken (source maps, too much JavaScript, a license that is not allowed) |
| `npm run preview` | Shows the build on http://localhost:4173, with the security headers |
| `npm test` | Quick tests of the small building blocks |
| `npm run e2e` | Every tool in Chromium, Firefox and WebKit. Build first. Needs `npx playwright install` once |

## Where things are

```
src/
  app/          the site around the tools: router, home page, text pages
  tools/        registry.tsx lists all tools, and each has a folder with its page
  components/   shared parts of the pages
    workspace/  what every tool shares: files, progress, cancel, results
    pdf/        PdfTool, JoinTool and their parts
    image/      ImageTool, ComposeTool and their parts
    audio/      SoundTool, the player and their parts
    video/      the video player
  engines/      the real work: pdf/, image/, audio/, video/, text/, ocr/
  workers/      runs the engines beside the page, so that it never freezes
  lib/          small helpers without any screen: names, sizes, page numbers, lists
  text/         all the text, for a later translation: en.ts for every page, tools.ts for the tools
scripts/        the security headers, and the step that writes the pages, leaves out unused styles and checks the build
tests/          unit/ for the building blocks, e2e/ for every tool in a browser
docs/           how to add a tool, SEO rules, decisions, and what is not tested yet
```

- The home page, search, menus and "Go on with this result" come from `src/tools/registry.tsx`.
- A tool is made from `ImageTool`, `PdfTool`, `SoundTool` or another frame, and is mostly its options.
- The security headers are in `scripts/headers.mjs`. The site is on Vercel, which reads them from `vercel.json`, and a unit test keeps both the same. The build also writes `dist/_headers` for Cloudflare.
- Who runs the site, and its address, are in `src/app/owner.ts`. The links to other projects in the large footer are in `src/lib/projects.ts`.
- `docs/decisions.md` says why things are the way they are, and `docs/pending-tests.md` what has not been tested.
- `AGENTS.md` has the rules of the code in short, for coding agents and for people.

**Adding a tool:** see `docs/adding-a-tool.md`. **Search engines (SEO),** for every new tool, page or address: see `docs/seo.md`.

## Hosting

The site is https://filesreload.pradeepjadhav.com, on Vercel, which builds and publishes every push to `main`. Its settings are in `vercel.json`.

The address is `SITE` in `src/app/owner.ts`. Change it when the site moves, or build with `SITE_ADDRESS`. `docs/seo.md` says what else a move needs.

For any other host, upload `dist/` as static files. The headers in `dist/_headers` must be sent with **every** file, because workers get their
security policy from their own file. Cloudflare reads that file by itself, and others need the same headers set in their own way.
