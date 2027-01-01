# Pending tests

What was changed but not fully tested yet. Everything here is tested together later. Then its lines are removed.
All tests passed last for version 1.6.0, on 1 January 2027: 131 unit tests, 191 in Chromium, 189 in Firefox (2 skipped) and 66 in WebKit (125 skipped,
since WebKit for Windows cannot draw in workers, record or play sound).

## Since 1.4.0

### Make image square: no extra room by default
- [x] New test, and the tests of this tool, in Chromium and Firefox
- [ ] Full run in Chromium, Firefox and WebKit
- [ ] By hand: a portrait photo only gets room left and right, a landscape one only above and below

### Pages for PDF and image tools (`/pdf/`, `/image/`), links to them, and new menus
- [x] `site` and `access` tests in Chromium, with new ones for the pages, the menus and a phone of 320 pixels
- [ ] Unit tests
- [ ] Full run in Chromium, Firefox and WebKit
- [ ] Menus with only the keyboard: open, move through, close with Escape
- [ ] Menus on a real phone, and on a tablet (two columns that scroll)
- [ ] A section link in a menu (such as "Make something new") from a tool page with unsaved results: asks first, then opens the section
- [ ] Back and forward between a section link and other pages
- [ ] Text contrast on the yellow top of `/image/`, in light and dark mode

### Opening a tool from the menu after the site was updated
- [x] By hand: the error came back with the old code after a new build, and the new code opens the tool
- [ ] New test in `site.spec.ts` ("although the site was updated in the meantime"), never run yet
- [ ] Without a connection, the message with "Reload" still comes
- [ ] After "Go on with this result", with the file of the next tool gone: the message comes, and the page does not reload by itself

### Make image square: always starts at 100%, and zooms out to 50%
- [x] By hand: starts at 100% although "Fill the shape" was remembered, and 50% shows the picture half as large
- [ ] New test in `zoom.spec.ts` ("begins at 100%, and can be made smaller"), never run yet
- [ ] Below 100% with other shapes (4:5, 16:9), with room on every side, and with several pictures

### Output size, quality, and shorter panels
- [x] By hand in Chromium: a square keeps its size at 50%, 100% and 200%, and gets smaller when that is chosen; a collage picture zoomed out
- [x] Measured: no tool scrolls its choices in a window of 1366 × 768 (24 of 52 did before)
- [ ] New tests, never run yet: "the size of a square stays…" in `zoom.spec.ts`, "the choices of a tool fit a laptop…" in `site.spec.ts`, "further away than its place" in `arrange.test.ts`
- [ ] Changed tests, never run yet: "zoomed and moved in its square", "room only where it needs it" and the format of a cropped picture
- [ ] Quality 100: time, memory and file size with large photos as JPG, WebP, AVIF and JPEG XL, and PDFs from photos, scans and redacted pages
- [ ] Filling and cutting is no longer remembered in Images to GIF, Images to PDF, Resize image and Image in many sizes
- [ ] The panels in Firefox and WebKit, on a tablet, and with larger text in the browser

### Audio: 19 new tools, `/audio/`, and the microphone
- [x] By hand in Edge: every tool once. Saved files were checked with ffmpeg (length, loudness, pitch, details, cover), MP3, M4A, WAV, FLAC and OGG
- [x] `audio-tools.spec.ts`, `access.spec.ts` and `audio.test.ts` in Chromium on Linux, after the rework of the player and of all 19 tools
- [x] By hand in Chromium: selecting, several cuts, loop, zoom, marks, tracks, live equalizer, recorder with a pretend microphone. Saved files were checked with ffprobe
- [x] The same tests in Chromium and Firefox on Windows, after the code review
- [x] Saving M4A in Edge: converted, with a low quality, below a size, and as a ringtone
- [ ] The same tests in WebKit, which has no sound on Windows
- [ ] Zoom with two fingers, dragging marks and tracks, and the handles of a selection on a real phone
- [ ] "Lower it while others play" with real music and a real voice, and the automatic silence level with a noisy recording
- [ ] "Keep the original sound" with videos from phones and cameras. It works for MP4 and MOV with AAC, not for WebM
- [ ] The choice of a microphone with several plugged in, and the warning when it is too loud
- [ ] Real Safari and iPhone. WebKit on Windows has no sound at all
- [ ] The voice recorder with a real microphone, in each browser: pause, a refused permission, a microphone that is unplugged
- [ ] How it sounds: pitch and speed with real songs and voices, loops in Mix audio, crossfades
- [ ] BPM and key with real songs, compared with known values
- [ ] An hour of stereo on a computer and on a phone
- [ ] Ringtones (.m4r) on a real iPhone
- [ ] Songs from a real collection: old details (ID3v2.2 and 2.4), large covers, 24 bits, 5.1 sound
- [ ] Keyboard and screen reader in the player, and text contrast on the mint top of `/audio/`

### Diff checker, QR codes, and `/code/`
- [x] `text-and-code.spec.ts` and `text.test.ts`
- [x] By hand in Chromium, at 1366 and 390 pixels, light and dark: a diff, and codes for a link, Wi-Fi and UPI that the scanner read again
- [ ] Joining a real Wi-Fi network with a code, on Android and iPhone, with special characters in its name
- [ ] Codes for UPI in real payment apps (Google Pay, PhonePe, Paytm, BHIM), up to the page before paying
- [ ] Photos of printed codes from a real phone: in bad light, from the side, and on a curved surface
- [ ] The QR tools in real Safari. WebKit on Windows cannot draw in workers, so the tests skip them there
- [ ] A screen reader in the table of changes

### Guides below the tools, and search engines
- [x] `guides.spec.ts` in Firefox and WebKit
- [ ] The sitemap, the structured data (Rich Results Test of Google) and the preview of a shared link on the real address, once `SITE` is set
- [ ] A screen reader when the guide goes away after the first click

### Developer tools, invoices, screen recorder and video tools
- [x] `developer-tools`, `invoice` and `video-tools` in Chromium, Firefox and WebKit (the recorder not in WebKit, which cannot record on Windows)
- [x] Videos of 929 MB and of 2.5 hours in Chrome, a file of 10 GB, and every picture of nine short clips compared with ffmpeg
- [ ] The recorder with a real screen, microphone and the sound of the computer. Only pretend ones were used
- [ ] A recording of 30 minutes, and the recorder in Safari on a Mac
- [ ] Videos from real phones and cameras, and on a phone
- [ ] An accountant has looked at an invoice
- [ ] Printing an invoice, and opening it in Acrobat

### Pages to read, and the large footer
- [x] `site.spec.ts` and `access.spec.ts` in Chromium, Firefox and WebKit
- [ ] A lawyer has read the legal pages
- [ ] The cookies and logs of the real host, compared with the privacy and cookies pages

## From before

- [ ] Zooming with two fingers on a real phone and a real touchpad (only simulated so far, in Chromium)
- [ ] All image tools in real Safari and on an iPhone. WebKit on Windows skips them
- The longer list of what was never tried is in [decisions.md](decisions.md), under "Not tested"

## How to run everything

```
npm run build
npx vitest run
npx playwright test --trace off
```

Run one browser at a time (`--project=firefox`), with 3 or 4 workers. Several at once, or other heavy work beside them, makes slow tests run out of time.

After copying the folder, delete `tests/.files` in the copy, so that the files are made again. Some copy programs round the times of files to whole
seconds, and WebKit for Windows then fails to read about half of them, with "This browser is too old".
