# Adding a tool

A new tool is a folder and an entry in a list. Nothing in the existing tools changes. Types and tests say when a step was forgotten.

## Steps

1. **Texts.** Add `TOOL.<name>` in `src/text/tools.ts`. Look first whether a shared text fits, such as `T.pages`, `T.output` or `T.paper`.
2. **Work.** If an engine has it already, go on. Otherwise add a function in `src/engines/pdf` or `src/engines/image`, and a job in
   `src/workers/pdf.worker.ts` that takes one object and returns the result. `runPdf("name", { … })` then knows its types.
   Sound has `src/engines/audio` and `src/workers/audio.worker.ts`, and pages call it through `src/workers/sound.ts`.
   Text has `src/engines/text` and `src/workers/text.worker.ts`, called through `src/workers/text.ts`.
   Videos have `src/engines/video` and `src/workers/video.worker.ts`, called through `src/workers/video.ts`.
   A picture edit is an `Op` in `src/engines/image/types.ts` with its case in `ops.ts`, so it also works in a row with other edits.
3. **Page.** Make `src/tools/<id>/index.tsx` from one of the frames below.
4. **List.** Add it to `src/tools/registry.tsx`. The id is its address, so use the words that people search for. It should stay forever.
5. **Guide.** Write `src/tools/<id>/guide.ts`, with the steps, formats, questions and related tools that stand below the tool. The type in
   `src/tools/guide.ts` says what goes where, and `merge-pdf` is an example. Every answer has to be true for the code. Correct it when the tool changes.
   `docs/seo.md` has the rules for its words, its title and its description, and says how other guides should lead to the new tool.
6. **Tests.** Add it to `tests/e2e/tool-names.ts`, and a test that opens the result and looks inside it.

## Frames

| Frame | For | Example |
| --- | --- | --- |
| `ImageTool` | One picture out of each picture. Brings format, quality, photo details and the preview | `round-corners` |
| `PdfTool` with `make` | One PDF out of each PDF. `preview` shows the result while choices change | `page-numbers` |
| `PdfTool` with `each` | Several files, or other kinds, out of each PDF | `split-pdf` |
| `SoundTool` | One sound out of each sound. Brings the player, format, quality and song details | `change-volume` |
| `JoinTool` | PDFs and pictures into one PDF | `merge-pdf` |
| `ComposeTool` | Several pictures on one, from places worked out in `lib/arrange.ts` | `join-images` |
| `Workspace` | Anything else. It brings files, progress, cancel, results and "Go on with this result" | `unlock-pdf` |
| None: `ToolHead` above a `workspace` of your own | A tool that starts without a file | `qr-code-generator` |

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
| Copying what was made | `CopyResult`. `Workspace` has it for a single text or picture |
| Finished files | `outName` and `pageSuffix` for names, `pdfOut`, `pdfNamed` and `noteOnFirst` in `workspace/entries.ts` |
| Pictures into a PDF | `picturesToPdf` with `PLAIN_LAYOUT` |
| Text boxes on a picture | `useTextBoxes`, `EditedBoxes` |
| The four corners of a sheet | `SheetEditor` |
| A brush | `EditedBrush` or `Brush`, `engines/image/stroke.ts` |
| Common values to press, shapes, many sizes | `Shortcuts`, `ShapePicker`, `SizePicker` |
| Handles to change a size, or an area of a picture | `SizeFrame`, `PictureCropper` |
| A tool for sounds | `SoundTool`, which gets the edits as `ops`. `SoundStage` in a `Workspace` where several sounds become one |
| Effects, which start at their defaults on every visit | `useEffects` in `components/audio/fields.tsx`, with `NumberSlider`, `SpanFields` and `FadeFields` |
| The part of each sound that is used | `useSpans`, and `engines/audio/spans.ts` to work with parts |
| The format and quality of a sound | `useSoundOutput`: `best` for each file, `bestOfAll` where they become one |
| Another edit of sound | a new kind of `AudioOp`, done in `engines/audio/dsp.ts` |
| Options that few people need | `MoreOptions` |
| Light and color, a frame around a picture | `AdjustFields`, `FrameFields` |
| Several files out of each picture, such as sizes | `versions` of `ImageTool` |
| A finished PDF that the preview made already | `useKept`, which `PdfTool` uses when it has `preview` |
| Marks over a page | children of `PageView` |
| Many jobs, a few at a time and in order | `lib/limited.ts` |
| What changed between two lists | `lib/diff.ts` |
| Colors or changes in many lines, and the rows of two texts | `engines/text/ranges.ts`, `engines/text/rows.ts` |
| A text out of a file, with limits | `lib/textFile.ts` |
| What a QR code says, and the texts for Wi-Fi and UPI | `lib/codes.ts` |
| A field for a long text or a file, and a result to copy | `TextSide`, `TextOutput` |
| Money in rupees, in numbers and words | `lib/rupees.ts` |
| A video to look at | `VideoView` |
| A text field that is there before its code | `useEarlyText`, so that what was typed is not lost |
| Something else on a narrow window | `useMedia`, where CSS alone is not enough |
| Rows and columns, CSV, Excel | `lib/table.ts`, `lib/xlsx.ts` |
| Sizes and positions | `lib/geometry.ts` |
| A WASM engine or a file it needs, loaded once | `engines/load.ts` |
| Drawing outside a worker | `lib/pictures.ts`, `lib/ink.ts` |

## Rules

- The guide is only there until somebody begins, so that a page in use has nothing to scroll to. `Workspace` takes care of it. A tool without files needs the
  classes `tool-page` and `workspace`: the first click, letter or file in it counts as the beginning.
- Files only go to our own workers. The tests fail on any request that is not a plain GET to our own address.
- State that belongs to a file goes through `useFileState`, so that it stays with that file and that page when another one is shown.
- Picture tools get the quick edit (crop, turn, flip, resize) in the file list by themselves. A tool that must not change the picture sets `asIs`.
- A picture as a result has an `origin`, or `lossless` when it was made out of several, so that the next tool does not start from a compressed file.
- What is remembered goes through `lib/cache.ts`, which has a limit in bytes. Remember finished files, not steps in between, and never by a key
  that leaves out something the result depends on. A result that depends on a password is not remembered.
- Long work gets a `signal` and reports progress. Cancel ends its worker.
- A failure is an `AppError` with a code that has a text in `T.errors`. Something to tell about a result is a note in `T.notes`.
- A new library needs a license that the build allows, and the license of what is compiled inside it has to be checked by hand.
