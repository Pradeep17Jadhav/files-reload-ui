# Adding a tool

A new tool is a folder and an entry in a list. Nothing in the existing tools changes. Types and tests say when a step was forgotten.

## Steps

1. **Texts.** Add `T.tool.<name>` in `src/text/en.ts`. Look first whether a shared text fits, such as `T.pages`, `T.output` or `T.paper`.
2. **Work.** If an engine has it already, go on. Otherwise add a function in `src/engines/pdf` or `src/engines/image`, and a job in
   `src/workers/pdf.worker.ts` that takes one object and returns the result. `runPdf("name", { … })` then knows its types.
   A picture edit is an `Op` in `src/engines/image/types.ts` with its case in `ops.ts`, so it also works in a row with other edits.
3. **Page.** Make `src/tools/<id>/index.tsx` from one of the frames below.
4. **List.** Add it to `src/tools/registry.tsx`. The id is its address, so use the words that people search for.
5. **Tests.** Add it to `tests/e2e/tool-names.ts`, and a test that opens the result and looks inside it.

## Frames

| Frame | For | Example |
| --- | --- | --- |
| `ImageTool` | One picture out of each picture. Brings format, quality, photo details and the preview | `round-corners` |
| `PdfTool` with `make` | One PDF out of each PDF. `preview` shows the result while choices change | `page-numbers` |
| `PdfTool` with `each` | Several files, or other kinds, out of each PDF | `split-pdf` |
| `JoinTool` | PDFs and pictures into one PDF | `merge-pdf` |
| `Workspace` | Anything else. It brings files, progress, cancel, results and "Continue with another tool" | `unlock-pdf` |

Each frame needs `settings`: everything that changes the result. When it changes, a finished result is put away. Passwords stay out of it:
`useSecret` has a number to use instead.

## Parts to use again

| Need | Use |
| --- | --- |
| Options that are remembered | `useSettings` (never for files, names or passwords) |
| Something for each file, such as its boxes | `useFileState` |
| A search that a newer one replaces | `useRestart` |
| Choices, sliders, colors | `ChoiceButtons`, `ChoiceRadios`, `ChoiceList`, `SliderField`, `ColorField` in `components/fields.tsx` |
| Which pages | `AnyPages` for several files, `usePageSelection` to click them |
| Boxes on a picture or a page | `BoxEditor`, `PageBoxes`, `BoxButtons` |
| Dragging into another order | `Sortable`, always with `MoveButtons` for people who cannot drag |
| A picture from the person | `PictureUpload` |
| Something shown again a moment after options change | `useMade` |
| Something read out of each PDF once, such as its words | `useFileData` |
| Text boxes on a picture | `useTextBoxes`, `EditedBoxes` |
| The four corners of a sheet | `SheetEditor` |
| A brush | `CutoutEditor`, `engines/image/stroke.ts` |
| Marks over a page | children of `PagePicture` |
| Many jobs, a few at a time and in order | `lib/limited.ts` |
| What changed between two lists | `lib/diff.ts` |
| Rows and columns, CSV, Excel | `lib/table.ts`, `lib/xlsx.ts` |
| Sizes and positions | `lib/geometry.ts` |
| Drawing outside a worker | `lib/pictures.ts`, `lib/ink.ts` |

## Rules

- Files only go to our own workers. The tests fail on any request that is not a plain GET to our own address.
- Long work gets a `signal` and reports progress. Cancel ends its worker.
- A failure is an `AppError` with a code that has a text in `T.errors`. Something to tell about a result is a note in `T.notes`.
- A new library needs a license that the build allows, and the license of what is compiled inside it has to be checked by hand.
