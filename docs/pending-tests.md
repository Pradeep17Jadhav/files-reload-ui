# Pending tests

What nobody has tested yet, mostly since it needs a real device, a real file or a person. Remove a line once it is done, and add what you could not test.

All tests passed last for version 1.6.0, on 1 January 2027: 132 unit tests, 191 in Chromium, 189 in Firefox (2 skipped) and 66 in WebKit (125 skipped,
since WebKit for Windows cannot draw in workers, record or play sound). After the questions of the guides changed, the tests of the guides, the site and most tools ran
again in Chromium, also against the real site.
On 2 January 2027, after PNG files got fewer colors and results a copy button, 136 unit tests and 196 in Chromium passed. After the links to other projects
in the footer, 137 unit tests and 197 in Chromium passed. After the longer guides, the unit tests and the tests of the site, the guides and access ran again in Chromium.
Firefox and WebKit have not run since 1 January.

## Everywhere

- [ ] Real Safari, iPhone, iPad and Android. In WebKit for Windows only the tools that work on whole PDF pages were tested
- [ ] Zooming with two fingers on a real phone and a real touchpad
- [ ] Screen readers, and every tool with only the keyboard (only Rearrange PDF pages was done from start to end)
- [ ] The panels of choices on a tablet, and with larger text in the browser
- [ ] Text contrast on the colored tops of `/image/` and `/audio/`, in light and dark mode

## Menus and pages

- [ ] Menus with only the keyboard, on a real phone, and on a tablet (two columns that scroll)
- [ ] A section link in a menu from a tool page with unsaved results: asks first, then opens the section
- [ ] Back and forward between a section link and other pages
- [ ] Without a connection, opening a tool shows the message with "Reload"
- [ ] After "Go on with this result", with the file of the next tool gone: the message comes, and the page does not reload by itself
- [ ] The structured data in the Rich Results Test of Google, and the preview of a shared link in chat apps
- [ ] A screen reader when the guide goes away after the first click
- [ ] A lawyer has read the legal pages
- [ ] The cookies and logs of Vercel, compared with the privacy and cookies pages

## PDF

- [ ] PDFs from real scanners and programs, real damaged files, and forms made by Acrobat, LibreOffice or offices. Ours are generated
- [ ] Results in Adobe Acrobat, and forms made here in it
- [ ] OCR with real scans, and in other languages than English. Scan to PDF with real photos of paper
- [ ] PDF to Excel with real statements, and its files in Excel itself
- [ ] Booklets on a real printer

## Pictures

- [ ] HEIC photos straight from an iPhone, RAW files from real cameras, and PSD files saved by Photoshop. Ours are generated
- [ ] Photo enhancer and Erase objects with real photos. Finding faces from the side, with masks and in crowds
- [ ] Make image square below 100% with other shapes (4:5, 16:9), with room on every side, and with several pictures
- [ ] Compress image with real PNG files, such as screenshots, logos with soft edges and photos: how they look at quality 75 and below
- [ ] "Copy picture" and "Copy text" in Firefox and Safari
- [ ] Quality 100: time, memory and file size with large photos as JPG, WebP, AVIF and JPEG XL, and PDFs from photos, scans and redacted pages

## Audio

- [ ] Dragging marks, tracks and the handles of a selection on a real phone
- [ ] "Lower it while others play" with real music and a real voice, and the automatic silence level with a noisy recording
- [ ] "Keep the original sound" with videos from phones and cameras
- [ ] The voice recorder with a real microphone, in each browser: pause, a refused permission, a microphone that is unplugged, several microphones, the warning when it is too loud
- [ ] How it sounds: pitch and speed with real songs and voices, loops in Mix audio, crossfades
- [ ] BPM and key with real songs, compared with known values
- [ ] An hour of stereo on a computer and on a phone
- [ ] Ringtones (.m4r) on a real iPhone
- [ ] Songs from a real collection: old details (ID3v2.2 and 2.4), large covers, 24 bits, 5.1 sound

## Video

- [ ] The screen recorder with a real screen, microphone and the sound of the computer, for 30 minutes, and in Safari on a Mac
- [ ] Videos from real phones and cameras, and on a phone

## Text and code, QR codes, invoices

- [ ] Joining a real Wi-Fi network with a code, on Android and iPhone, with special characters in its name
- [ ] Codes for UPI in real payment apps (Google Pay, PhonePe, Paytm, BHIM), up to the page before paying
- [ ] Photos of printed codes from a real phone: in bad light, from the side, and on a curved surface
- [ ] An accountant has looked at an invoice. Printing one, and opening it in Acrobat

## How to run everything

```
npm run build
npx vitest run
npx playwright test --trace off
```

Run one browser at a time (`--project=firefox`), with 3 or 4 workers. Several at once, or other heavy work beside them, makes slow tests run out of time.

After copying the folder, delete `tests/.files` in the copy, so that the files are made again. Some copy programs round the times of files to whole
seconds, and WebKit for Windows then fails to read about half of them, with "This browser is too old".

If Firefox fails with "spawn UNKNOWN", the browsers were installed from inside an app of the Windows Store. Copy the folder of Firefox from
`%LOCALAPPDATA%\ms-playwright` to a folder outside of AppData, and set `PLAYWRIGHT_BROWSERS_PATH` to that.

The test files are made by `tests/e2e/fixtures.ts`, except the small HEIC pictures and videos in `tests/e2e/samples`.
