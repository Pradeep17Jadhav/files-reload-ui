# Pending tests

What was changed but not fully tested yet. Everything here is tested together later. Then its lines are removed.
All tests passed last for version 1.4.0 (commit `11dae38`).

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
