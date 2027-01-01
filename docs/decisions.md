# Decisions

Written for versions 1.0.0 to 1.4.0 (52 tools), December 2026. The numbers were measured on one Windows 11 laptop.

## Engines

| Job | Chosen | Why |
| --- | --- | --- |
| Whole-page work (merge, split, remove, organize, rotate), passwords | qpdf 12.2 (WASM) | It copies pages without touching their content, and removed pages are really gone from the file. AES-256 took 171 ms for 200 pages |
| Drawing on pages (numbers, watermark, crop, images to PDF) | `@cantoo/pdf-lib` | Plain JavaScript, so nothing large to download |
| Page pictures | PDFium (WASM) | 200 small pictures in 287 ms, using about 19 MB |
| Writing images | jSquash (MozJPEG, WebP, AVIF, JPEG XL, OxiPNG) | Smaller files than browsers write, and the same in every browser |
| GIF, TIFF, ZIP | gifenc, utif2, client-zip, fflate | Small and MIT licensed |

**Repair PDF** tries qpdf first. qpdf can not repair a PDF that was cut off, so then pdf-lib collects what is left and the list
of pages is built again. The page says that parts can be missing.

**Finding faces** does not use MediaPipe, which the plan named as a candidate. Its package sends usage numbers to a Google
address, has MPL-2.0 code inside, and is about 14 MB. Instead, `src/engines/image/tflite.ts` runs the same small Google model
(BlazeFace, Apache-2.0, 230 KB, hosted by us) with a few hundred lines of our own. It looks at the whole picture and at parts of it.

**OCR** uses `tesseract.js-core` directly, inside our own worker. The usual `tesseract.js` package fetches its files from another
site by default. The language files (24 languages) are hosted by us, and only the chosen ones are fetched. Three pages took 3.4 s.

**Remove background** runs U²-Net (small, 4.6 MB, Apache-2.0) in ONNX Runtime (MIT), with one thread, since more need headers that
this site does not send. The first use downloads about 19 MB, or about 8 MB when the host compresses it. The edges are then moved
onto those of the picture by our own code. It works well for people and things in front of a calm background. Fur, and places as
busy as a parked motorcycle, come out partly wrong, which is why there is a brush to erase and bring back.

**Compare PDF, PDF to Excel, Scan to PDF** (finding the paper, laying it flat) and reading camera RAW files are our own code.

**Erase objects** is our own code (PatchMatch): places in the hole are filled with pieces from around them. It adds nothing to download and works on
small things in front of even or textured backgrounds. It does not know what a face or a building looks like, so large objects come out wrong. An AI
model for this would add a large download. The tool is a brush for the person's own photos. It is not offered as a watermark remover, and
nothing finds or removes watermarks or the marks of AI pictures by itself, since those tell who made a picture and how.

**Photo enhancer** measures each photo (range of light, middle, color cast on gray parts) and sets the same sliders that the Photo editor has. It is not AI.

## Tried and left out

| Item | Why |
| --- | --- |
| Upscale | The small free models looked no better than normal resizing, and left a grid. A good one would take about 10 seconds for each square of 256 pixels (an estimate from measured speed), and its faster version is a file over the 25 MiB limit |
| Word, PowerPoint and Excel to PDF | The only faithful engine is LibreOffice. It is MPL, larger than 25 MiB, and needs several threads |
| PDF to PowerPoint | Only pictures of pages on slides would be possible. "PDF to images" does that already |
| PDF to PDF/A | No free checker or converter runs in a browser, so we could not promise that the result really is PDF/A |
| HTML to PDF, HTML to image | A page that is opened as a file cannot load its pictures and styles here. Printing to PDF in the browser does it better |

These are judgments from reading and small trials, not from building each one.

## Own small pieces instead of libraries

- **Router and page builder.** The site has 59 plain pages. Our own router is smaller than React Router, and needs no script
  inside the HTML, so the security policy can forbid those.
- **Talking to workers.** Cancel ends the worker at once, whatever it is doing. Idle workers are closed to free memory.

- **Dragging** (`src/components/Sortable.tsx`). UIReload's List moves rows by a small handle. Pages lie in a grid, and the whole page is grabbed. A finger
  has to rest on a page first, so that it can still scroll. Buttons and Shift with the arrow keys do the same.
- **GIFs that move** are read by our own code, so that every browser gives the same frames.

## How tools behave

- **Dragging pages** works where the order matters: Rearrange PDF pages, Merge (also between files), Images to PDF, Make files fit, Extract and
  Remove. Tools that leave the order alone, such as Rotate or Page numbers, do not offer it.
- **Rearrange PDF pages** is "Organize PDF" in the plan. Its name and address use the words that people search for.
- **Redact PDF** turns each page with a box into a picture of 200 dots per inch, and removes details, bookmarks, attachments and
  form fields from the whole file. A test looks for the removed words in every unpacked part of the file. "Find words" also looks in
  form answers and notes, but not in scanned pages.
- **Forms.** Answers in letters that PDF fonts lack are shown as a picture, and the field still holds the text.
- **Sign PDF** makes a visible signature only, and says so.
- **Presets.** Each number was read on the official page named beside it in `src/lib/presets.ts`. Sizes without a page that could be
  read (Gmail, UPSC, YouTube banner, Schengen) were left out.
- **PDF to Excel** finds rows and columns by the room between words. Simple tables come out right. Tables with merged cells, or with
  text in several lines in a cell, need work afterwards. The page and each result say to compare. Text that starts with `=` is never a formula.
- **Create PDF form** makes text, long text, checkbox and list fields. A tick in one place, a signature or a calculation is not offered.
- **Scan to PDF** has a "Take a photo" button on phones, which opens the camera of the phone itself.
- **Camera RAW** files are not developed. The largest JPG that the camera put inside is used, as photo viewers do.
- **Photoshop files** are read as the whole picture that is stored beside the layers. Without it, or in CMYK, the page says so.
- **Image to SVG** is for logos and drawings. A photo turns into a poster.

- **JPEG XL** is not shown by most browsers, so the picture before and after is a PNG made for the screen.

- **Edits in a row** (resize, then rotate) are done on the original pixels and saved once, so quality is lost only once. This holds for the quick edit
  in the file list too. A joined picture or a collage goes to the next tool as a PNG.
- **What is remembered.** Finished pictures (at most 16, 48 MB), small previews and opened copies in the worker (6, 64 MB), PDFs that a preview made (6, 64 MB)
  and page pictures (40, 24 MB). The oldest go first, one file may take a quarter at most, and all is forgotten when the tool is left. So a picture that is
  turned four times is there at once the second time around. Steps in between are not kept, except for erasing, which is slow.
- **Photo details** are cut out of JPG, PNG and WebP without saving the picture again. Which way is up stays.
- **GIF** has no half-clear pixels, so clear areas get a solid color. A GIF that moves keeps moving, unless it is saved as another format.
- **Protected PDFs** are turned away by every tool except Unlock PDF, also when only changing is restricted.
  Unlock only tries the password that was typed.
- **Compress PDF** makes pictures smaller and leaves text alone. It skips pictures with masks or unusual colors, since these
  can change their look. When a picture's size on the page is unclear, it keeps more pixels.
- **Watermarks in Hindi, emoji and so on** are drawn as a picture, since the fonts in every PDF reader lack those letters.
  They can not be selected as text.
- **Protect PDF writes AES-256.** The PDF engine built into Windows (`Windows.Data.Pdf`) can not open that, with any password.
  Chrome and Edge's engine, PDFium, can. AES-128 opens in both but is weaker.
- **HEIC** is read by the browser if it can (Safari), otherwise by `libheif-js`. That is LGPL-3.0, which the owner approved on
  30 December 2026. It must stay a separate, unchanged file: the build checks this, and the license page has the texts and links.
  It is 2 MB and is only fetched for the first HEIC photo. HEIC can not be written, so results are JPG unless another format is chosen,
  and photo details are not carried over. iPhone colors (Display P3) are converted by our own code, since Firefox does not do it.

- **Preview of the result.** Merge and Images to PDF make the real file in the background and show it, so the preview is what will be
  downloaded. Above 120 MB of files this waits for a button. Every tool shows its finished file before the download, except
  Protect PDF, whose result only opens with the password.
- **Page sizes.** Pictures in Merge PDF get the page size of the first PDF, or A4. Any page can get another width and height in Merge,
  Images to PDF and Rearrange PDF pages. The content is fitted in, in the middle, and pictures keep all their pixels.

## Zooming

- **One place for all of it** (`src/components/Zoom.tsx`). A stage has one zoom level, with buttons and a list. 100% is the real size: one pixel of a
  picture is one pixel of the page, and paper has 96 dots to the inch. Two pages beside each other are zoomed and scrolled together.
- **Every pointer** (`src/components/usePinch.ts`): two fingers on a screen or a touchpad, a wheel with Ctrl or Cmd, and the keys + - 0. A plain wheel
  scrolls, as everywhere else. Zoomed in, the mouse drags the view where a drag does nothing else, and its wheel button does so everywhere.
- **Where a gesture means something better, it does that.** It changes the crop area, the size in Resize image and Resize PDF pages, a picture in a collage, a
  signature or text under the pointer, the picture in Make image square (its buttons too), and the size of the tiles where pages are chosen. Elsewhere the buttons always change the view.
- **Sharpness.** Zoomed in, pages are drawn again in steps, up to 16 megapixels, and pictures up to 4000 pixels.
- **Resize image** starts with the size the picture has, for each new set of files. Small pictures are shown in their real size, large ones are zoomed out to fit.

## Look

- The site has its own look since 1.4.0: berry (`#b80f6e`) is the primary color, marigold (`#ffb31a`) the marker pen and the color of image tools,
  plum the dark panel, and Gabarito (OFL, served by the site itself) the font of titles. The sign of the site is a sheet of paper with a folded corner: in the logo, the drop area and every tool card.
- UIReload is changed through its CSS variables at the top of `src/styles.css`. It sets them again wherever a `data-uir-scheme` is, so ours are set there too.
- The home page shows tools by task. A new tool names its section with `topic` in `src/tools/registry.tsx`; the sections are `TOPICS`, their words `T.topics`.

- **The privacy promise** comes first: in the title of the home page, in a colored panel there and on the privacy page, and as a badge on every tool. All
  its words are in `T.promise`. Working without a connection is not promised, since parts of a tool are downloaded when they are first needed.
- Everything UIReload has a component for uses it. Made by hand, since it has none: the crop frame, the line between before and
  after, the nine positions for a watermark or number, and the picture of a page inside its Tile.
- From 960 pixels wide and 544 high, an open tool fits the window. Only the lists, the options and the page grid scroll inside.
  The home page with all 52 tools, and phones, still scroll.

## Speed

The phone numbers below (paint, reaction, main-thread tasks) are from before the layout changed on 30 December 2026.


| What | Target | Measured |
| --- | --- | --- |
| JavaScript for the home page | 200 KB | 136.1 KB |
| Extra for a tool page | 100 KB | 51.3 KB at most |
| Largest Contentful Paint, simulated phone (4 times slower processor, 1.6 Mbit/s, 150 ms delay) | 2.5 s | 1.8 to 2.0 s |
| Slowest reaction to a click, 4 times slower processor | 200 ms | 112 ms |
| Main-thread tasks while working | 50 ms | Up to 90 ms with the processor slowed 4 times. **Not met there.** These are the page showing results, not the file work, which is in workers. Not measured without slowing |
| Opening a 48 megapixel photo | none set | 0.4 s |
| Engines on the home page | None | None, checked by a test |

Compressing **to a target size** saves the file several times to find the best result. A 2 megapixel photo to 50 KB took 4 to
7 seconds, and a PDF with 4 pictures to 300 KB took 7 to 9 seconds, with progress and Cancel on screen.

## Tested

- Chromium, Firefox 162, and Chrome and Edge as installed on this computer: every tool, with the no-upload check in each test.
- Results were read by other programs: images by Pillow, PDFs by PDFium and by the PDF engine of Windows.
- Difficult files: locked, damaged, empty, wrong extension, mixed and turned pages, 500 pages, 48 megapixels, sideways photos,
  clear areas, Hindi and emoji names. All of them are generated by `tests/e2e/fixtures.ts`, except the small HEIC pictures in
  `tests/e2e/samples`, which were generated once with pillow-heif.
- Width of 320 pixels, dark mode, and one whole job with only the keyboard.

## Not tested

- **Real Safari, iPhone, iPad and Android.** Playwright's WebKit for Windows can not draw in workers. There, only the PDF
  tools that work on whole pages were tested; all image tools were skipped.
- Screen readers, and every tool by keyboard (only Rearrange PDF pages was done from start to end).
- HEIC photos straight from an iPhone. Ours are generated ones.
- Photo enhancer and Erase objects with real photos. They were tried with generated ones only.
- Booklets on a real printer.
- PDFs from real scanners and programs. The scanned ones here are made of generated pictures.
- Adobe Acrobat.
- RAW files from real cameras, and PSD files saved by Photoshop. Ours are generated.
- OCR with real scans and in most languages. Only English was read, once with Hindi beside it. Scan to PDF with real photos of paper.
- PDF to Excel with real statements, and its files in Excel itself. Only their contents were checked.
- Forms made here, in Acrobat. They were opened and filled in with our own tool.
- The site on a real host. The headers were tested with the local preview.
- Finding faces was tried with one free portrait and drawn faces only. Side views, masks and crowds were not tried.
- Real damaged files, and forms made by Acrobat, LibreOffice or offices. Ours are generated.

## If Firefox does not start in the tests

When the browsers were installed from inside a Windows Store style app, Firefox can fail with "spawn UNKNOWN". Copy its folder
from `%LOCALAPPDATA%\ms-playwright` to a folder outside AppData and set `PLAYWRIGHT_BROWSERS_PATH` to that.

## Quality and the panel of choices

- Every tool writes at quality 100, which the owner asked for. Only Compress image and Compress PDF go lower, since that is what they are for. Files can get larger than the originals.
- A square keeps its size at every zoom. "Smaller when zoomed in" never makes up pixels.
- What cuts something off a picture, such as "Fill the frame", is not remembered between visits.
- The choices of every tool fit a window of 1366 × 768 without scrolling. Keep hints to one line, put the label beside a field, and two short sliders in a `Pair`.
