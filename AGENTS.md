# FilesReload: for coding agents

A website with PDF, image, audio, video, and text and code tools. All work happens in the browser of the visitor: React 19, TypeScript and Vite, with WASM engines in workers.
There is no server part.

**The promise: no file ever leaves the device.** No uploads, no outside addresses, no tracking. The security policy in `scripts/headers.mjs` blocks
other addresses, and the browser tests fail on any request that is not a plain GET to the site itself. Do not loosen either of them.

## Before writing UI

The project uses the `uireload` component library. First read `node_modules/uireload/dist/docs/llms.txt`. It lists every component and when to use it,
and links to a page with props, defaults and an example for each. Prefer it over what you remember, and over UI made by hand.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The site for development |
| `npm run typecheck` | Only the types |
| `npm run build` | Types, build, one HTML file for each page, and the checks for licenses and size |
| `npm run preview` | The build on http://localhost:4173, with the security headers |
| `npm test` | Unit tests. One file: `npx vitest run tests/unit/audio.test.ts` |
| `npm run e2e` | Browser tests. They use the **build**, so build first. A part: `npx playwright test audio-tools --project=chromium` |

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/tools/registry.tsx` | The list of all tools. Pages, menus and search come from it |
| `src/tools/<id>/` | The page of one tool, mostly its options, and `guide.ts` with what stands below it. Tools do not import from each other |
| `src/components/` | Shared parts: `fields.tsx`, `hooks.ts`, `layout.tsx`, `MoreOptions.tsx`, and more |
| `src/components/workspace/` | The frame of every tool: files, progress, cancel, results |
| `src/components/pdf/`, `image/`, `audio/` | The frames for one kind of file (`PdfTool`, `ImageTool`, `SoundTool`) and their parts |
| `src/engines/pdf/`, `image/`, `audio/`, `video/`, `text/`, `ocr/` | The real work, without any UI or visible text |
| `src/workers/` | Runs the engines. Pages call `clients.ts` for PDF and pictures, `sound.ts` for audio, `video.ts` for videos, and `text.ts` for texts |
| `src/lib/` | Small helpers without UI, and `projects.ts` with the other projects of the owner, which the large footer links to |
| `src/app/` | The site around the tools: router, home page, footer. `infoPages.ts` lists the pages to read, such as privacy and terms, and `owner.ts` has the address of the site and who runs it |
| `src/text/` | All visible text. `en.ts` has what every page may need, `tools.ts` what only single tools say (`TOOL`) |
| `scripts/` | Security headers, and the step that writes the pages, leaves out unused styles and checks the build |
| `tests/unit/`, `tests/e2e/` | Vitest and Playwright |

Engines never import from `components`, `tools`, `app`, `workers` or `text`.

**Audio:** start with `SoundTool`, or with `SoundStage` in a `Workspace` when several sounds become one. Use `useEffects`, `useSpans` and
`useSoundOutput` for effects, the chosen part, and format and quality. An edit is an `AudioOp` in `src/engines/audio/types.ts`, done in `dsp.ts`.
Firefox empties the samples of an `AudioBuffer` for everyone else once it plays, so the player gets a copy from `bufferOf`.

**Video:** nothing is decoded. `src/engines/video/` reads the index, writes a new one, and builds the result from parts of the chosen file that stay unread.
A file over the limit in `src/lib/limits.ts` is turned away before it is read. Keep it so: a large video must never freeze the page.

**Tools without files** (the diff checker, the QR code generator, the developer tools, the invoice generator, the screen recorder) have no `Workspace`: a `page tool-page` with `ToolHead`, and `workspace` with their own
parts. What is typed there is never remembered, and is only ever shown as text. What a QR code says is never a link to press.

## Rules

- **Reuse first.** Look at "Parts to use again" in `docs/adding-a-tool.md` before you write a new part. What two tools need is shared.
- **Text** that people see goes in `src/text/en.ts` or, for a single tool, `src/text/tools.ts`, in short and plain words.
- **Code** is compact, strict TypeScript. Comments are short, in plain words, and say why. They do not tell the history of the code.
- **Guides** (`guide.ts`) must stay true. Change the one of a tool when you change what it opens, saves or can do.
- **Search engines (SEO):** before you add, rename or remove a tool, a page or an address, or change a title, a description or a guide, read `docs/seo.md`. In short:
  all text is in the built HTML, each page has a title and a description of its own, a published address is never changed without a redirect, and text for search
  engines never gets in the way of a tool in use.
- **Legal and privacy pages** must stay true. Change them, and their date in `T.footer.changed`, when you change what is stored, sent or promised.
- **Slow work** runs in a worker, reports progress, and stops when its `signal` says so.
- **Errors** are an `AppError` with a code that has a text in `T.errors`.
- **Speed:** measure before and after, and check that the result is still the same.
- **Licenses:** the build refuses GPL, LGPL, AGPL, MPL and CC-BY-NC packages. Only libheif and LAME (both LGPL) are approved, and each stays a separate,
  unchanged file. Check by hand what is compiled inside a new package, and credit it in `src/app/engineLicenses.ts`. The build stops at an engine that it does not know.
- **Size:** at most 180 KB of JavaScript and 70 KB of styles on the home page, 100 KB more on a tool page, and 25 MiB for a file. No page loads the code of a tool
  that is not open, and an engine only comes with the first file. The build and a test check it.
- **Tests:** a bug fix gets a test that would have found it, where that is possible. A new tool gets one that looks inside its result.

## Documents to read, and to keep true

- `docs/adding-a-tool.md`: the steps, frames and shared parts. Update it when you add a shared part.
- `docs/seo.md`: how search engines find the pages, and what each new tool, page or address has to bring. Update it when that changes.
- `docs/decisions.md`: why things are the way they are, and what was left out. Read it before you change a library or a default, and update it with them.
- `docs/pending-tests.md`: what nobody has tested yet. Add what you could not test, and remove what you did.
- `README.md`: for people who are new here. Update it when a command or a folder changes.

There is no changelog, and the owner does not want one for this project. Do not add it: the commits say what changed, and `docs/decisions.md` says why.
