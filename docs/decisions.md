# Decisions

Written for versions 1.0.0 and 1.1.0, December 2026. The numbers were measured on one Windows 11 laptop.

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

## Own small pieces instead of libraries

- **Router and page builder.** The site has 35 plain pages. Our own router is smaller than React Router, and needs no script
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
- **JPEG XL** is not shown by most browsers, so the picture before and after is a PNG made for the screen.

- **Edits in a row** (resize, then rotate) are done on the original pixels and saved once, so quality is lost only once.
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

## Look

- Everything UIReload has a component for uses it. Made by hand, since it has none: the crop frame, the line between before and
  after, the nine positions for a watermark or number, and the picture of a page inside its Tile.
- From 960 pixels wide and 544 high, an open tool fits the window. Only the lists, the options and the page grid scroll inside.
  The home page with all 30 tools, and phones, still scroll.

## Speed

The phone numbers below (paint, reaction, main-thread tasks) are from before the layout changed on 30 December 2026.


| What | Target | Measured |
| --- | --- | --- |
| JavaScript for the home page | 200 KB | 124.6 KB |
| Extra for a tool page | 100 KB | 45.5 KB at most |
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
- PDFs from real scanners and programs. The scanned ones here are made of generated pictures.
- Adobe Acrobat.
- The site on a real host. The headers were tested with the local preview.
- Finding faces was tried with one free portrait and drawn faces only. Side views, masks and crowds were not tried.
- Real damaged files, and forms made by Acrobat, LibreOffice or offices. Ours are generated.

## If Firefox does not start in the tests

When the browsers were installed from inside a Windows Store style app, Firefox can fail with "spawn UNKNOWN". Copy its folder
from `%LOCALAPPDATA%\ms-playwright` to a folder outside AppData and set `PLAYWRIGHT_BROWSERS_PATH` to that.
