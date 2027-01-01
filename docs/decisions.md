# Decisions

Written for versions 1.0.0 to 1.4.0 (52 tools), December 2026, with the audio tools (71 tools), the diff checker, the QR codes, the developer tools, the invoice generator and the video tools (84 tools) added in January 2027. The numbers were measured on one Windows 11 laptop.

## Engines

| Job | Chosen | Why |
| --- | --- | --- |
| Whole-page work (merge, split, remove, organize, rotate), passwords | qpdf 12.2 (WASM) | It copies pages without touching their content, and removed pages are really gone from the file. AES-256 took 171 ms for 200 pages |
| Drawing on pages (numbers, watermark, crop, images to PDF) | `@cantoo/pdf-lib` | Plain JavaScript, so nothing large to download |
| Page pictures | PDFium (WASM) | 200 small pictures in 287 ms, using about 19 MB |
| Writing images | jSquash (MozJPEG, WebP, AVIF, JPEG XL, OxiPNG) | Smaller files than browsers write, and the same in every browser |
| Sound: MP3 and OGG | LAME and libvorbis (WASM), from `wasm-media-encoders` | Small (133 KB and 451 KB), and the same in every browser |
| Sound: speed and pitch | Signalsmith Stretch (WASM) | Clean for music and voices, and MIT. The usual one, SoundTouch, is LGPL |
| Sound: M4A | The AAC encoder of the browser, and `mp4-muxer` | An encoder of our own would be large, and AAC has patents |
| Colors in code | highlight.js, with 24 languages | BSD-3-Clause, needs nothing else. 1 MB of JavaScript took 0.64 s, in a worker |
| Reading QR codes | ZXing-C++ (WASM), from `zxing-wasm` | MIT around Apache-2.0. Finds turned and small codes, and several at once. Its file is hosted by us, since the package would fetch it from another site |
| Hashes | `hash-wasm` | MIT. It takes a file in parts, which the browser's own `crypto.subtle` cannot, and it has MD5 |
| Videos | Our own code for MP4, MOV, WebM and MKV | Only the index is written again. FFmpeg would be 30 MB, slow, and partly GPL |
| Making QR codes | The `QRCode` component of UIReload | Already there, so nothing to add |
| GIF, TIFF, ZIP | gifenc, utif2, client-zip, fflate | Small and MIT licensed |

**Repair PDF** tries qpdf first. qpdf can not repair a PDF that was cut off, so then pdf-lib collects what is left and the list
of pages is built again. The page says that parts can be missing.

**Finding faces** does not use MediaPipe, which the plan named as a candidate. Its package sends usage numbers to a Google
address, has MPL-2.0 code inside, and is about 14 MB. Instead, `src/engines/image/tflite.ts` runs the same small Google model
(BlazeFace, Apache-2.0, 230 KB, hosted by us) with a few hundred lines of our own. It looks at the whole picture and at parts of it.

**OCR** makes a page level first when its lines lean, since leaning words are often read wrongly. It uses `tesseract.js-core` directly, inside our own worker. The usual `tesseract.js` package fetches its files from another
site by default. The language files (24 languages) are hosted by us, and only the chosen ones are fetched. Three pages took 3.4 s.

**Remove background** runs U²-Net (small, 4.6 MB, Apache-2.0) in ONNX Runtime (MIT, with Eigen inside, which is MPL-2.0 and credited), with one thread, since more need headers that
this site does not send. The first use downloads about 19 MB, or about 8 MB when the host compresses it. The edges are then moved
onto those of the picture by our own code. It works well for people and things in front of a calm background. Fur, and places as
busy as a parked motorcycle, come out partly wrong, which is why there is a brush to erase and bring back.

**Audio** is opened by the browser itself (`decodeAudioData`), which also reads the sound of videos. It is then worked on as plain
numbers in `src/engines/audio`: trimming, mixing, loudness (EBU R 128), equalizer, beat and key, FLAC, WAV and song details are our own code.
- **LAME** (LGPL) writes MP3. The owner approved it on 1 January 2027. Like libheif it stays a separate, unchanged file, which the build checks.
  Shine, the other known open source MP3 writer, is LGPL too, so there is nothing to gain by changing.
- **What the LGPL asks of us** is done on `/licenses/`: who made it, the full license texts, links to the source of exactly the versions in use, and
  the right to change and replace these files. After an update of `wasm-media-encoders` or `libheif-js`, correct the versions and links there by hand.
- **M4A** cannot be written in Firefox, which has no AAC encoder. The choice is not shown there, and "Same as original" gives MP3.
- **Mediabunny** (MPL) and ffmpeg (LGPL or GPL, 30 MB) are not used. `mp4-muxer` is marked as replaced by Mediabunny, but works and is MIT.
- **Long files** need memory: opened sound takes about 10 MB for each minute of stereo. An hour is fine on a computer, and can be too much for a phone.
- **The next tool** gets the sound as a WAV with 32 bits, so that several edits do not lose quality each time.
- **Edit song details** does not touch the sound, and keeps details that it does not show.
- **Bitrate.** A file keeps about the bitrate that it came with, so that an edit does not make it larger. A file without one, such as a WAV, gets
  192 kbit/s in stereo and 128 in mono. MP3 knows only certain steps, and the nearest one that is not lower is used. Edge on Windows writes AAC
  only from 96 to 192 kbit/s, so lower choices cannot be pressed for M4A there. Several files that become one get the best bitrate among them.
- **A size limit** counts the details and the cover too. A cover that would take more than half of it is left out.
- **Ringtones** are 29.95 seconds at most, since AAC is made of packets, and the last one can go over the 30 seconds that an iPhone takes.
- **The player has its own copy** of a sound. Firefox takes the samples away from everything else once they are played.
- **Nothing changed, nothing saved.** The button waits until something is set, since each new MP3 loses a little quality. In a batch, files that
  would stay the same are given back as they came.
- **Effects start at their defaults** on every visit. Only the format, the quality and the looks of a picture are remembered.
- **Loudness of mono** is measured as if it played on two sides, as Audacity does. Otherwise voices would come out 3 dB too loud.
- **Keep the original sound** copies AAC out of MP4 and MOV into an M4A, without opening it. It cuts at the nearest 23 milliseconds.
- **The keys of the player** work on the whole page, except while typing: Space, I and O for the ends of a selection, L for the loop, + and − to zoom.
- The voice recorder needs `microphone=(self)` in the headers. Nothing listens before the button is pressed.
- Left out: noise removal, separating voices from music, and speech to text. Each needs a large model.

**Diff checker** is our own code on top of `lib/diff.ts`, in a worker.
- One text can have 5 million letters and 200,000 lines. Above 300,000 letters it is not shown in the field, since typing there would stop the page,
  and above 1 million in both together there are no colors. Of more than 1500 rows, only those near the window are drawn.
- Lines that are still 40% alike stand beside each other, and the words that changed are marked. Very long lines are marked from the first to the last change.
- The language comes from the name of the file. For pasted text it is a guess, which can be wrong, so it can be chosen.
- highlight.js writes HTML. We only take the positions of its colors from it, so pasted code can never become part of the page.

**QR codes** are two tools, since people look for each by its own name.
- Only how a code looks is remembered, never a link, a password or a payment.
- **UPI** codes have the ID, the name, the amount, INR and a note. They are for paying a person or shop, and have no signature of a bank.
- **The scanner opens nothing.** It shows the text, and the name of the website as the browser would understand it. To use a link, a person copies it.
- **No live camera.** On a phone, "Take a photo" opens the camera app of the phone. Scanning live would need `camera=(self)` in the headers and a
  permission, and phones can do that themselves already.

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
| Compress or convert videos, video to GIF | It would keep the processor busy for minutes and can freeze the tab. The owner does not want that |
| HTML to PDF, HTML to image | A page that is opened as a file cannot load its pictures and styles here. Printing to PDF in the browser does it better |

These are judgments from reading and small trials, not from building each one.

## Pages to read

- All of them are in `src/app/infoPages.ts`, which makes their addresses and their links in the footer. Pages without a tool have the large footer.
- **Every sentence has to be true for the code.** A change in what is stored, sent or promised changes these pages too, and the date in `T.footer.changed`.
- **Who runs the site** is in `src/app/owner.ts`, as its owner gave it. The contact page, the legal notice, the privacy page and the terms take it from there.
- The pages were not checked by a lawyer. They do not claim to follow a certain law or standard.

## Own small pieces instead of libraries

- **Router and page builder.** Every page is a plain file. Our own router is smaller than React Router, and needs no script
  inside the HTML, so the security policy can forbid those.
- **Talking to workers.** Cancel ends the worker at once, whatever it is doing. Idle workers are closed to free memory.

- **Guides and search engines.** Each tool has steps, formats and questions below it, which search engines need to tell the pages apart. They are in the HTML, and
  go away as soon as somebody opens a file or begins to type, so that the work fits the window and nothing scrolls. "How to use this tool" in the footer then opens
  them in a dialog. The questions are in an accordion, which must not be `lazy`: closed answers then stay in the HTML, and Google counts them in full.
- **The rules for search engines** and for new pages are in `docs/seo.md`.
- **No ratings and no FAQ markup.** We have no ratings to show, and Google no longer shows questions of ordinary sites in its results.
- **The address of the site** is `SITE` in `src/app/owner.ts`. Without it, the build leaves out everything that needs a whole address: canonical links,
  the sitemap, the preview picture for shared links and structured data.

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
- **Videos** are never decoded or compressed again. A cut can therefore only begin at a key picture, and the page shows where that is. 1 GB is the limit on a
  computer and 500 MB on a phone, checked before anything is read. With 929 MB in Chrome, a trim took up to 6 s, the page never stood still for over 0.1 s (0.65 s once, on a
  first visit), and all of Chrome used up to 1.2 GB. Opened sound is large: an hour took 5 GB, so from videos over 30 minutes (10 on a phone) it is only copied.
- **Screen recorder.** Chrome and Edge save MP4 as `avc3`, since their `avc1` loses the picture when a shared window changes its size. The copy gets the usual name `avc1`. It
  waits until the sound really runs, which can take some seconds. It ends at 30 minutes or 950 MB, since all of it is in the open tab.
- **Invoice generator.** The places for a tax invoice follow rules 46, 49 and 50 of the CGST rules, rounding section 170 of the act, and the state codes the
  e-invoice portal. Sums use whole numbers, never floating point. Tax rates are typed by the person, and it promises nothing about the law. Words in Indian scripts are
  pictures in the PDF, since pdf-lib cannot join their letters.
- **Text to search with a pattern** runs in a worker, which is stopped after 2 seconds, since some patterns never end.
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
  The home page with all tools, and phones, still scroll.

## Speed

The phone numbers below (paint, reaction, main-thread tasks) are from before the layout changed on 30 December 2026.


| What | Target | Measured |
| --- | --- | --- |
| JavaScript for the home page | 180 KB | 170.5 KB |
| Styles | 70 KB | 59 KB |
| Extra for a tool page | 100 KB | 74.5 KB at most |
| Everything for the first visit, before a file is added | none set | 279 KB for the home page, 297 to 341 KB for a tool |
| Largest Contentful Paint, simulated phone (4 times slower processor, 1.6 Mbit/s, 150 ms delay) | 2.5 s | 1.8 to 2.0 s |
| Slowest reaction to a click, 4 times slower processor | 200 ms | 112 ms |
| Main-thread tasks while working | 50 ms | Up to 90 ms with the processor slowed 4 times. **Not met there.** These are the page showing results, not the file work, which is in workers. Not measured without slowing |
| Opening a 48 megapixel photo | none set | 0.4 s |
| Engines on the home page | None | None, checked by a test |

**What a page loads.** The styles of UIReload are one file for 120 components. `scripts/unusedStyles.mjs` leaves out those that no script of the site can show, which
took the styles from 101 to 59 KB. The texts of the tools are apart from the others. What stays in every page is React, the menus with all tools, and the font. The
texts of all tools still come together, 13 KB, since a file for each would save less than it costs in requests. Nothing is loaded ahead: no service worker, no loading on hover.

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
