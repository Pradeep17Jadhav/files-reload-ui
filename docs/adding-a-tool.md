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
| `ComposeTool` | Several pictures on one, from places worked out in `lib/arrange.ts` | `join-images` |
| `Workspace` | Anything else. It brings files, progress, cancel, results and "Go on with this result" | `unlock-pdf` |

Each frame needs `settings`: everything that changes the result. When it changes, a finished result is put away. Passwords stay out of it:
`useSecret` has a number to use instead.

Each frame also takes `stage` (what is worked on, for the file that is shown), `options` (the choices beside it), `blocked` (why the button
cannot be pressed yet) and `background` (what reads each file, which goes on while another file is shown).

## Parts to use again

| Need | Use |
| --- | --- |
| Options that are remembered | `useSettings` (never for files, names or passwords) |
| Something for each file, such as its boxes | `useFileState` |
| Something looked up in each file by itself, such as its paper | `Task` in the `background` of the frame |
| Something read out of each PDF once, such as its words | `useFileData`, with its `background` given to the frame |
| A search with a button, which says what it found | `useSearch` |
| Any other work that newer work replaces | `useRestart` |
| Choices, sliders, colors | `ChoiceButtons`, `ChoiceRadios`, `ChoiceList`, `SliderField`, `ColorField` in `components/fields.tsx` |
| Which pages | `AnyPages` for several files, `usePageSelection` to click them |
| Boxes on a picture | `useBoxes` with `EditedBoxes` or `BoxEditor`, and `BoxButtons` |
| Boxes on the pages of a PDF | `usePageBoxes` with `PageBoxes`, and `BoxButtons` |
| Dragging into another order | `Sortable`, always with `MoveButtons` for people who cannot drag |
| A picture from the person | `PictureUpload` |
| Something shown again a moment after options change | `useMade`, or `useEditedPicture` for edits of a picture |
| What stands in the stage | `StageFigure` around a preview, `StageNote` for words in its place, `Pager` to turn its pages |
| Undo and clear | `UndoButtons` |
| Something of our own that is dragged or moved with keys | `isMainPress` and `arrowStep` in `components/pointer.ts` |
| Finished files | `outName` and `pageSuffix` for names, `pdfOut`, `pdfNamed` and `noteOnFirst` in `workspace/entries.ts` |
| Pictures into a PDF | `picturesToPdf` with `PLAIN_LAYOUT` |
| Text boxes on a picture | `useTextBoxes`, `EditedBoxes` |
| The four corners of a sheet | `SheetEditor` |
| A brush | `EditedBrush` or `Brush`, `engines/image/stroke.ts` |
| Common values to press, shapes, many sizes | `Shortcuts`, `ShapePicker`, `SizePicker` |
| Handles to change a size, or an area of a picture | `SizeFrame`, `PictureCropper` |
| Light and color, a frame around a picture | `AdjustFields`, `FrameFields` |
| Several files out of each picture, such as sizes | `versions` of `ImageTool` |
| A finished PDF that the preview made already | `useKept`, which `PdfTool` uses when it has `preview` |
| Marks over a page | children of `PagePicture` |
| Many jobs, a few at a time and in order | `lib/limited.ts` |
| What changed between two lists | `lib/diff.ts` |
| Rows and columns, CSV, Excel | `lib/table.ts`, `lib/xlsx.ts` |
| Sizes and positions | `lib/geometry.ts` |
| A WASM engine or a file it needs, loaded once | `engines/load.ts` |
| Drawing outside a worker | `lib/pictures.ts`, `lib/ink.ts` |

## Rules

- Files only go to our own workers. The tests fail on any request that is not a plain GET to our own address.
- State that belongs to a file goes through `useFileState`, so that it stays with that file and that page when another one is shown.
- Picture tools get the quick edit (crop, turn, flip, resize) in the file list by themselves. A tool that must not change the picture sets `asIs`.
- A picture as a result has an `origin`, or `lossless` when it was made out of several, so that the next tool does not start from a compressed file.
- What is remembered goes through `lib/cache.ts`, which has a limit in bytes. Remember finished files, not steps in between, and never by a key
  that leaves out something the result depends on. A result that depends on a password is not remembered.
- Long work gets a `signal` and reports progress. Cancel ends its worker.
- A failure is an `AppError` with a code that has a text in `T.errors`. Something to tell about a result is a note in `T.notes`.
- A new library needs a license that the build allows, and the license of what is compiled inside it has to be checked by hand.
