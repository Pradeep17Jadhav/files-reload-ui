import type { TextTag } from "../engines/audio/types";
import type { InvoiceKind } from "../lib/invoice";
import type { JsonProblem } from "../engines/text/json";
import { counted } from "./en";

/** `page 3`, `pages 1-3, 5`, from numbers as `formatPages` writes them. */
const pagesBy = (numbers: string): string => `${/[,-]/.test(numbers) ? "pages" : "page"} ${numbers}`;

/** What only single tools say. Apart from the other texts, so that pages without a tool do not load it. */
export const TOOL = {
  trimAudio: {
    run: "Save selection", runCut: "Delete and save", mode: "What to do", keep: "Keep selection", cut: "Delete selection", length: "Length",
    cutHint: "Drag over each part that should go.", undoCut: "Keep this part after all", snap: "Snap to quiet moments",
    ringtone: "iPhone ringtone (M4R, 30 s at most)", runRingtone: "Save ringtone", nothingLeft: "Choose a smaller part, so that something is left.",
  },
  joinAudio: {
    run: "Join", name: "joined", order: "Drag the files into the order you want. Choose one to set its own part.", even: "Same loudness for all",
    crossfade: "Crossfade", gap: "Pause between", part: (name: string) => `Use from ${name}`, next: "Before the next file", joins: { same: "As for all", crossfade: "Its own crossfade", gap: "Its own pause" }, seconds: "Seconds",
  },
  convertAudio: {
    run: "Convert", more: "Advanced", less: "Hide advanced", rate: "Sample rate", channels: "Channels", bits: "Bit depth", same: "Same as original", hertz: (rate: number) => `${rate / 1000} kHz`, sides: { 1: "Mono", 2: "Stereo" }, depth: (bits: number) => `${bits} bits`,
  },
  extractAudio: { run: "Extract audio", keep: "Keep the original sound", keepHelp: "Saved as M4A exactly as it is in the video, so nothing is lost.", long: "This video is long, so its sound is saved as it is, as M4A. Opening it here would take too much memory.", insteadLink: "For audio files there is Convert audio." },
  compressAudio: {
    run: "Compress", kinds: "Made for", music: "Music", voice: "Voice", mono: "One channel (mono)",
    rates: { 192: "Very good, 192 kbit/s", 128: "Good, 128 kbit/s", 96: "Fair, 96 kbit/s", 64: "Speech, 64 kbit/s", 48: "Low, 48 kbit/s", 32: "Smallest, 32 kbit/s" },
    tooLow: "Your browser cannot write M4A this small", about: (size: string) => `About ${size}`, aboutMono: (size: string) => `About ${size}, in mono`, more: "As large as your file, or larger",
  },
  changeVolume: {
    run: "Change volume", mode: "How", modes: { gain: "Louder or quieter", level: "Normalize loudness", peak: "As loud as possible" }, db: "Volume",
    peakHelp: "Brings the highest peak to -1 dB. Nothing is squeezed or cut off.",
    loudness: "Target", targets: { "-14": "Music apps (-14 LUFS)", "-16": "Podcasts (-16 LUFS)", "-23": "TV and radio (-23 LUFS)", own: "My own" }, lufs: "Loudness",
    level: "Loudness", highest: "Highest peak", held: "The loudest moments are held down, so that they do not crackle. With less volume, the sound stays as it is.", silent: "Silence",
  },
  changeSpeed: {
    run: "Change speed", speed: "Speed", common: "Common speeds", pitch: "Keep the pitch", length: "New length", lengths: (before: string, after: string) => `${before} becomes ${after}`,
    tempo: "By tempo", now: "BPM now", wanted: "BPM wanted", looking: "Listening for the beat…",
  },
  changePitch: {
    run: "Change pitch", semitones: "Semitones", cents: "Fine tuning", voice: "Keep voices natural",
    key: (before: string, after: string) => (before === after ? `Key: ${before}` : `Key: ${before} becomes ${after}`), looking: "Listening for the key…", noKey: "No key was found in this sound.",
  },
  fadeAudio: { run: "Add fades" },
  removeSilence: {
    run: "Remove silence", auto: "Find the level by itself", threshold: "Silence threshold", least: "Shortest silence", keep: "Pause to keep", how: "How much", presets: { gentle: "Gentle", normal: "Normal", tight: "Tight" },
    looking: "Looking for silence…", found: (n: number, length: string) => `${counted(n, "pause")}, ${length} removed`, none: "No silence was found. Try a shorter one, or a higher threshold.", level: (db: number) => `Everything below ${db} dB counts as silence.`,
  },
  splitAudio: {
    run: "Split", mode: "Where to split", modes: { marks: "At my marks", parts: "Into equal parts", minutes: "Every few minutes", silence: "At every silence" },
    here: "Split here", undo: "Undo", clear: "Remove all", parts: "Number of parts", minutes: "Minutes in each part", count: (n: number, all: number) => (n === all ? counted(n, "file") : `${n} of ${counted(all, "file")}`), looking: "Looking for silence…",
    hint: "Drag a mark to move it. Double-click removes it.", list: "Parts", save: (n: number) => `Save part ${n}`, name: (n: number) => `Name of part ${n}`, play: (n: number) => `Play part ${n}`, pause: (n: number) => `Pause part ${n}`, join: (n: number) => `Join part ${n} with the next`, nothing: "Choose at least one part to save.",
    none: { marks: "Play to a place, and press “Split here”.", parts: "Choose at least 2 parts.", minutes: "This sound is shorter than one part.", silence: "No silence was found. Try a shorter one, or a higher threshold." },
  },
  reverseAudio: { run: "Reverse", what: "What to reverse", all: "All of it", part: "Only a part" },
  mixAudio: {
    run: "Mix", name: "mix", at: "Starts at", loop: "Repeat until the others end", volume: (name: string) => `Volume of ${name}`, mute: (name: string) => `Mute ${name}`, solo: (name: string) => `Only hear ${name}`, clip: (name: string) => `${name}. Arrow keys move it.`,
    duck: "Lower it while others play", duckHelp: "For music under a voice. It goes down before someone speaks, and comes back after.", depth: "Lower by", silent: "Every track is muted.", hint: "Drag a track to where it should start.",
  },
  equalizer: {
    run: "Apply equalizer", preset: "Presets", bands: "Ten bands", band: (frequency: number) => (frequency < 1000 ? `${frequency} hertz` : `${frequency / 1000} kilohertz`), bandHelp: "Double-click for no change",
    curve: "How each tone changes",
    presets: { flat: "Flat", bass: "Bass boost", bassMore: "Strong bass boost", lessBass: "Bass cut", treble: "Treble boost", both: "Bass and treble boost", voice: "Clear voice" },
    mine: "My presets", name: "Name of the preset", save: "Save preset", forget: (name: string) => `Delete ${name}`,
  },
  toMono: {
    what: "Make it", kinds: { mono: "Mono", swap: "Left and right swapped", stereo: "Stereo, from mono" }, runs: { mono: "Convert to mono", swap: "Swap left and right", stereo: "Convert to stereo" },
    from: "Use", sides: { both: "Both channels", left: "Only the left one", right: "Only the right one" },
    already: { mono: "This file is mono already.", swap: "A mono file has only one side.", stereo: "This file is stereo already." },
  },
  songDetails: {
    run: "Save details",
    names: {
      title: "Title", artist: "Artist", album: "Album", albumArtist: "Album artist", year: "Year", genre: "Genre", track: "Track", disc: "Disc", composer: "Composer", comment: "Comment", lyrics: "Lyrics", bpm: "BPM", key: "Key",
    } satisfies Record<TextTag, string>,
    clear: "Remove all details", more: "More details", fewer: "Fewer details", fromName: (many: boolean) => (many ? "Fill in from the file names" : "Fill in from the file name"), toAll: "Use for all files", toAllHelp: "Copies the artist, album, year, genre, disc, composer and cover to every file.",
    cover: "Cover", addCover: "Add a cover", otherCover: "Change cover", noCover: "Remove cover", empty: "No cover yet",
  },
  bpmKey: {
    run: "Save BPM and key in the files", csv: "Download CSV", listName: "bpm-and-key", file: "File", looking: "Listening to your files…", unknown: "Not found", mono: "Mono", stereo: "Stereo",
    half: "Half", double: "Double", tap: "Tap along", tapping: (n: number) => `Tap along (${n})`, tapHelp: "Press in time with the beat. Four taps are enough.", table: "All files", nothing: "Neither a beat nor a key was found.", noRoom: "BPM and key cannot be saved in this kind of file.",
    names: { bpm: "BPM", key: "Key", camelot: "Camelot", loudness: "Loudness", peak: "Highest peak", length: "Length", rate: "Sample rate", channels: "Channels" },
  },
  waveform: {
    run: "Save picture", style: "Style", styles: { round: "Round bars", bars: "Bars", solid: "Wave", line: "Line" }, clear: "Transparent background", width: "Width", height: "Height",
    sizes: "Size", presets: { banner: "Banner", wide: "Wide", square: "Square", story: "Story" }, bar: "Bar width", gap: "Space between", gradient: "Two colors", second: "Second color",
  },
  recorder: {
    run: "Save recording", name: "Recording", start: "Start recording", another: "Record another", asking: "Waiting for the microphone…", pause: "Pause", resume: "Resume", stop: "Stop",
    clean: "Reduce noise and echo", countdown: "Count down from 3", microphone: "Microphone", usual: "The one your system uses", unnamed: (n: number) => `Microphone ${n}`, loud: "Too loud. Move back a little, or turn the microphone down.",
    loudness: "Loudness", same: "As recorded", even: "Podcast level", mono: "One channel (mono), best for speech",
  },
  merge: { run: "Merge into one PDF", name: "merged", pictures: "Page size for pictures", match: "Like the PDF pages, or A4" },
  split: {
    run: "Split PDF", mode: "How to split", ranges: "By page ranges", rangesHelp: "Each range becomes a file: 1-3, 4-10",
    every: "Every few pages", everyLabel: "Pages in each file", single: "One file per page", none: "Type page ranges, or click pages.",
  },
  remove: { run: "Remove pages", all: "At least one page has to stay.", none: "Choose the pages to remove.", order: "You can also drag pages to change the order of those that stay." },
  extract: { run: "Extract pages", separate: "Save each page as its own file", none: "Choose the pages to extract.", order: "Drag pages to choose the order they are saved in." },
  rearrange: {
    run: "Save PDF", empty: "All pages are deleted. Undo, or add a page.",
    hint: "Drag pages to put them anywhere. Selected pages move together. On a touch screen, hold a page first.",
  },
  compress: { run: "Compress PDF" },
  toImages: { run: "Convert to images", dpi: "Resolution", screen: "Screen, 96 DPI", good: "Good, 150 DPI", print: "Print, 300 DPI", fine: "Fine print, 600 DPI" },
  fromImages: {
    run: "Create PDF", name: "images", paper: "Page size",
    orientation: "Orientation", auto: "Auto", portrait: "Portrait", landscape: "Landscape",
    margin: "Margin", none: "None", small: "Small", large: "Large",
    fit: "Picture", contain: "Show all of it", cover: "Fill the page",
  },
  rotatePdf: { run: "Rotate PDF", turn: "Turn", right: "Right 90°", half: "180°", left: "Left 90°" },
  numbers: {
    run: "Add page numbers", style: "Style", start: "First number", size: "Text size", margin: "Distance from the edge",
    styles: { n: "1", "page-n": "Page 1", "n-of-total": "1 / 10", "page-n-of-total": "Page 1 of 10" },
  },
  watermark: { run: "Add watermark" },
  cropPdf: { run: "Crop PDF", hidden: "Cropping hides the rest of the page, but does not delete it from the file. Others can bring it back.", page: "Page shown", all: "Make the area smaller than the page." },
  protect: {
    run: "Protect PDF", password: "Password", again: "Repeat the password", differ: "The passwords are not the same.",
    none: "Type a password.", warning: "Write the password down. Nobody can open the file without it, and we cannot recover it.",
  },
  unlock: { run: "Unlock PDF", password: "Password of the file", none: "Type the password of the file.", help: "Only the password you type is tried.", locked: "This PDF is locked", lockedHelp: "Type its password to unlock it. You can look at the result before you download it." },
  repair: {
    run: "Repair PDF",
    promise: "This brings back what can still be read. Some damage cannot be undone, and missing parts stay missing, so look through the result.",
  },
  fill: {
    run: "Save the form", fixed: "Make the answers permanent", fixedHelp: "They become part of the page, and nobody can change them in a form reader.",
    none: "This PDF has no fields to fill in. It may only look like a form, or be a scan.", hint: "Type here, or click a field on the page.",
    elsewhere: (pages: string) => `No fields on this page. There are some on ${pagesBy(pages)}.`, required: "Required",
  },
  sign: {
    run: "Sign PDF", kind: "Your signature", draw: "Draw", type: "Type", picture: "Picture", pad: "Sign here with a mouse, a pen or a finger. You can also type your name instead.",
    clear: "Clear", words: "Your name", style: "Style", styles: { flowing: "Flowing", formal: "Formal", plain: "Plain" },
    clearPaper: "Make the paper clear", none: "Make your signature first.", nowhere: "Put your signature on a page.",
    placeHint: "Drag it to its place, or click anywhere on a page to add another one.", add: "Add to this page",
    visual: "This puts a picture of your signature on the page. It is not a digital signature with a certificate. Your signature is not saved.",
  },
  redact: {
    run: "Redact PDF", hint: "Drag over anything you want to remove.", find: "Find words", findPlaceholder: "A name or a number", mark: "Mark",
    found: (n: number) => (n === 1 ? "1 place was marked." : `${n} places were marked.`),
    notFound: "Nothing was found. Scanned pages have no text to search, so draw a box there.",
    count: (n: number, pages: string) => `${counted(n, "box", "boxes")} on ${pagesBy(pages)}`,
    none: "Mark something to remove.",
    warning: "This cannot be undone. Pages with a box become pictures, so their text can no longer be selected. Details, bookmarks, attachments and form fields are removed too.",
    check: "What was under the boxes is gone from this file. Look through all pages, and keep your original somewhere safe.",
  },
  details: {
    run: "Save details", removeAll: "Remove all details", removeAllHelp: "Title, author, dates, programs and hidden copies of them.",
    names: { title: "Title", author: "Author", subject: "Subject", keywords: "Keywords", creator: "Made with", producer: "PDF written by" },
    created: "Created", changed: "Last changed", unknown: "not known",
  },
  extractImages: {
    run: "Extract images", small: "Also save tiny pictures", smallHelp: "Icons and lines smaller than 48 pixels.",
    note: "You get the pictures as they are stored in the PDF, not photos of the pages. JPG pictures come out unchanged, and others as PNG.",
  },
  scan: {
    run: "Create PDF", name: "scan", view: "What to show", cornersView: "Corners", pageView: "Page",
    hint: "Drag the corners onto the corners of the paper.", looking: "Looking for the paper in your photos.",
    notFound: "The paper was not found in this photo. Drag the four corners onto it.", whole: "Use the whole photo",
    corners: ["Top left corner", "Top right corner", "Bottom right corner", "Bottom left corner"].map((name) => `${name}. Arrow keys move it.`),
    look: "Look", looks: { color: "Clean, in color", gray: "Clean, in gray", ink: "Black and white", photo: "As in the photo" },
    asScanned: "Like the paper",
  },
  ocr: {
    run: "Read the text", language: "Language of the text", second: "Second language", noSecond: "None",
    output: "Save as", outputs: { pdf: "PDF you can search and copy from", txt: "Plain text" },
    hint: "This reads scans and photos on your device. The first time, the files for a language are downloaded, up to 10 MB. Handwriting is not read well.",
    nothing: "No text was found. Check the language, or try a sharper scan.",
    allText: "Every page has text already, so nothing had to be read.",
    skipped: (n: number) => (n === 1 ? "1 page already had text and was left as it was." : `${n} pages already had text and were left as they were.`),
    unsure: (pages: string) => `The text was hard to read on ${pagesBy(pages)}, so check it for mistakes.`,
  },
  comparePdf: {
    run: "Save report", name: "changes", order: "The first file is the older one. Move the files to swap them.",
    another: "Add a second PDF", anotherHelp: "Then you see what changed between the two.", two: "Compare two files at a time. Remove the others.",
    comparing: "Comparing the files…", same: "No differences were found.", next: "Next page with changes",
    found: (pages: number, removed: number, added: number) =>
      `${pages === 1 ? "1 page differs" : `${pages} pages differ`}: ${counted(removed, "word")} removed, ${added} added.`,
    looks: "Also compare how it looks", looksHelp: "Finds changed pictures, lines and colors.",
    older: "Older file", newer: "Newer file", notInOlder: "This page is new.", notInNewer: "This page was removed.",
    legend: { removed: "Removed text", added: "New text", looks: "Looks different" },
  },
  fit: { run: "Make it fit", name: "documents" },
  blur: {
    run: "Blur", find: "Find faces", none: "Find faces, or drag over a part of a picture.",
    looking: "Looking for faces…", auto: "Find faces by itself", way: "How to choose", boxes: "Boxes", brush: "Brush",
    brushHint: "Paint over anything you want to hide.", soft: "Soft edge", opacity: "Opacity", opacityHelp: "Below 100%, what is under it can still be seen a little.",
    found: (n: number) => `${n === 1 ? "1 face was found." : `${n} faces were found.`} Check every picture, since some can be missed.`,
    notFound: "No faces were found. Drag over them yourself.", hint: "Drag over anything you want to hide.",
    look: "Look", blur: "Blurred", pixels: "Squares", color: "Solid color", strength: "Strength", round: "Round shape",
  },
  compressImage: { run: "Compress" },
  convert: { run: "Convert" },
  resize: {
    run: "Resize", mode: "Resize by", pixels: "Pixels", percent: "Percent", preset: "Common",
    width: "Width", height: "Height", scale: "Scale", lock: "Keep the proportions", enlarge: "Allow making small pictures larger",
    common: "Common", widths: "Common widths", fit: "If the shape is different",
    fits: { inside: "Keep the shape, fit inside", cover: "Fill the size, cut the rest", pad: "Add clear sides", exact: "Stretch" },
    auto: "Automatic", missing: "Type a width or a height, or drag the handles.", same: "Choose another size first.",
  },
  cropImage: { run: "Crop" },
  rotateImage: { run: "Rotate", left: "Turn left", right: "Turn right", flipX: "Flip sideways", flipY: "Flip upside down", angle: "Straighten" },
  round: { run: "Round corners", unit: "Measure in", px: "Pixels", percent: "Percent", all: "Radius", each: "Set each corner on its own", tl: "Top left", tr: "Top right", br: "Bottom right", bl: "Bottom left" },
  meme: { run: "Create meme", none: "Type some text first." },
  photo: {
    run: "Save picture", part: "What to change", light: "Light and color", text: "Text",
  },
  enhance: {
    run: "Enhance", looking: "Looking at your photos…", amount: "Strength",
  },
  erase: { run: "Save picture", hint: "Paint over what should go. It is filled in with what lies around it. Small things on an even background work best.", none: "Paint over something first." },
  favicon: {
    run: "Create icons", margin: "Room around the picture", color: "Icon color", filled: "Color behind every icon",
    colorHelp: "Phones need a color behind clear parts. The other icons stay clear, unless you turn on the switch.",
    name: "Name of your site", yourSite: "Your site", snippet: "Put the files in the main folder of your site, and these lines in the head of your pages.", copy: "Copy the lines",
    small: "This picture is small, so the large icons will look soft. A drawing (SVG) or at least 512 pixels looks best.",
    inTab: "Icon in a browser tab", onApple: "iPhone home screen", onAndroid: "Android home screen",
  },
  cutout: {
    run: "Save picture", looking: "Looking for what to keep…", first: "The first time, about 10 MB are downloaded. Your picture stays here.",
    failed: "The background could not be found. You can still erase it yourself.",
    hint: "Paint over what is wrong: erase what should go, or bring back what is missing.", brush: "Brush", erase: "Erase", keep: "Bring back",
  },
  trace: {
    run: "Convert to SVG", colors: "Colors", colorsHelp: "Fewer colors make a cleaner drawing and a smaller file.",
    detail: "Detail", details: { simple: "Simple shapes", normal: "Normal", fine: "Fine" },
    hint: "Works best for logos, icons and drawings. A photo turns into a poster of flat colors.",
  },
  createForm: {
    run: "Save the form", kind: "New field", kinds: { text: "Text", long: "Long text", check: "Checkbox", choice: "List of choices" }, names: { text: "Text", long: "Long text", check: "Checkbox", choice: "Choice" },
    hint: "Click a page to put a field there, or drag to draw it.", add: "Add a field", name: "What it asks for", nameHelp: "Readers show it as a hint.",
    choices: "Choices", choicesHelp: "One on each line.", required: "Has to be filled in", none: "Put a field on a page first.", noChoices: "Type the choices for each list.",
  },
  toExcel: {
    run: "Convert to Excel", view: "What to show", table: "Table", page: "Page", xlsx: "Excel (XLSX)", csv: "CSV, for any program", together: "All pages in one table",
    hint: "Rows and columns are found by the room between the words. This works best for simple tables, such as lists and bank statements.",
    check: "Compare the table with the PDF before you rely on it.",
  },
  sizes: { run: (n: number) => `Make ${counted(n, "size")}`, none: "Choose at least one size.", fit: "If the picture is not square" },
  square: {
    run: "Make square", runShape: "Change the shape", side: "Output size", fit: "Show", whole: "Whole picture", fill: "Fill the shape", zoom: "Zoom of the picture",
    same: "Unchanged", real: "Smaller when zoomed in",
    area: "Picture in its new shape. Drag it or use the arrow keys to move it, and + and - to zoom.",
  },
  border: {
    run: "Add border", style: "Style", styles: { thin: "Thin", wide: "Wide", dark: "Black", instant: "Instant photo", card: "Soft card" },
    foot: "More room below", shadow: "Shadow",
  },
  splitImage: {
    run: (n: number) => `Split into ${counted(n, "piece")}`, grids: "Common grids, across × down", columns: "Across", rows: "Down", shape: "Shape of each piece",
    hint: "The pieces are numbered from the top left, row by row.", tooSmall: "This picture is too small for so many pieces.",
  },
  join: {
    run: "Join pictures", name: "joined", direction: "Direction", down: "In a column", across: "Side by side",
    size: "Sizes", match: "Line them up", keep: "Keep each size", align: "Alignment", aligns: { start: "Start", center: "Middle", end: "End" },
    gap: "Gap", edge: "Room around the edge too", radius: "Round corners", hint: "Drag the files to change their order.",
  },
  collage: {
    run: "Save collage", name: "collage", layout: "Layout", layoutName: (n: number, total: number) => `Layout ${n} of ${total}`,
    gap: "Gap", radius: "Round corners", zoom: "Zoom of this picture", side: "Longest side",
    cell: (name: string) => `${name}. Arrow keys move the picture inside its place.`,
    hint: "Drag a picture to move it, or to swap two.", many: (n: number) => `A collage takes up to ${n} pictures. Remove some.`,
  },
  gif: {
    run: "Create GIF", name: "animation", delay: "Seconds for each picture", loop: "Play again and again", order: "Order", forward: "Forward", both: "Forward and back",
    side: "Longest side", fit: "Pictures of another shape", contain: "Show all of it", cover: "Fill the frame", play: "Play", pause: "Pause", hint: "Drag the files to change their order.",
  },
  colors: {
    run: "Save colors", name: "colors", palette: "Main colors", count: "How many", picked: "Your colors", none: "Click the picture to pick a color.", clear: "Clear",
    format: "Write colors as", output: "Save as", outputs: { txt: "Text", css: "CSS variables", json: "JSON" }, area: "Picture to pick colors from. Arrow keys move the marker, and Space picks.",
    copy: (color: string) => `Copy ${color}`,
  },
  resizePdf: { run: "Resize PDF", mode: "Resize by", size: "Page size", none: "Choose a new page size, or drag the handles." },
  sheets: {
    run: "Create sheets", order: "Order", orders: { normal: "One page after the other", booklet: "Booklet to fold", repeat: "The same page again and again" },
    booklet: "Print it on both sides, flipped on the short edge, and fold the sheets in the middle.",
    count: "Pages on each sheet", paper: "Paper", margin: "Margin", lines: "Lines around the pages",
  },
  metadata: { run: "Remove details", none: "No photo details were found in this file.", found: "This file has photo details, such as the camera, date or location." },
  diff: {
    run: "Compare", edit: "Change the texts", before: "Before", after: "After", swap: "Swap sides", none: "Add both versions first.",
    view: "View", views: { split: "Side by side", one: "One column" }, spaces: "Ignore spaces", only: "Only changes", language: "Colors for", guess: "Automatic", guessed: (name: string) => `Automatic (${name})`, plain: "No colors", noColors: "This text is too long for colors.",
    comparing: "Comparing…", same: "Both texts are the same.", sameSpaces: "Both texts are the same, apart from spaces.", endings: "The files end their lines in different ways (Windows and Unix).",
    removed: (n: number) => `${counted(n, "line")} removed`, added: (n: number) => `${counted(n, "line")} added`, previous: "Previous change", next: "Next change", place: (n: number | null, total: number) => (n === null ? counted(total, "change") : `Change ${n} of ${total}`),
    table: "Changes", wasRemoved: "Removed", wasAdded: "Added", show: (n: number) => `Show ${counted(n, "unchanged line")}`, skipped: (n: number) => `${n} letters not shown`,
  },
  makeCode: {
    kind: "What is in it", kinds: { text: "Link or text", wifi: "Wi-Fi", upi: "UPI" }, text: "Link or text", textExample: "https://example.com", code: "Your QR code", name: "qr-code",
    wifi: "Name of the network", password: "Password", safety: "Security", safeties: { WPA: "WPA, WPA2 or WPA3", WEP: "WEP (old)", nopass: "None" }, hidden: "Hidden network", short: "WPA passwords usually have 8 to 63 letters.",
    upi: "UPI ID", upiExample: "name@bank", wrongUpi: "A UPI ID looks like name@bank.", payee: "Name of the receiver", amount: "Amount in rupees", amountHelp: "Leave it empty to let the payer choose.", wrongAmount: "Type an amount such as 250 or 99.50.", note: "Note",
    check: "Scan it with your payment app before you share it.",
    empty: { text: "Type a link or a text.", wifi: "Type the name and the password of the network.", upi: "Type a UPI ID and the name of the receiver." }, wrong: "Check the marked fields first.", tooLong: "This is too long for a QR code.",
    looks: "Look", lessLooks: "Hide look", shape: "Squares", shapes: { square: "Square", rounded: "Round", dots: "Dots" }, color: "Color", background: "Background", pale: "Many phones cannot read this. Use a dark color on a light background.",
    level: "Can still be read when", levels: { L: "7% is damaged", M: "15% is damaged", Q: "25% is damaged", H: "30% is damaged" }, size: "Size of the PNG", pixels: (n: number) => `${n} × ${n} pixels`, png: "Download PNG", svg: "Download SVG",
  },
  scanCode: {
    run: "Save as text", name: "qr-codes", looking: "Looking for QR codes…", found: (n: number) => `${counted(n, "QR code")} found`, number: (n: number) => `Code ${n}`, copy: (n: number) => `Copy code ${n}`,
    none: "No QR code was found", noneHelp: "Try a sharper picture, where the whole code can be seen from the front.",
    kinds: { link: "Link", wifi: "Wi-Fi", upi: "UPI payment", email: "Email", phone: "Phone number", message: "Text message", place: "Place on a map", contact: "Contact", event: "Event", login: "Sign-in secret", text: "Text" },
    site: "Website", network: "Network", password: "Password", safety: "Security", noPassword: "None", hidden: "Hidden", yes: "Yes", payee: "Receiver", id: "UPI ID", amount: "Amount", note: "Note", all: "Everything in the code",
    careful: { link: "Is this the website you expect? Nothing was opened.", upi: "Check who gets the money before you pay.", login: "This creates sign-in codes for an account. Do not share it." },
  },
  invoice: {
    kind: "Kind of document", kinds: { tax: "Tax invoice (with GST)", plain: "Invoice without GST", supply: "Bill of supply", receipt: "Receipt" } satisfies Record<InvoiceKind, string>,
    part: "Part", parts: { document: "Document", from: "You", to: "Customer", items: "Items", more: "More" },
    number: "Number", date: "Date", due: "Due date", name: "Name", sellerName: "Business name", address: "Address", gstin: "GSTIN", state: "State", contact: "Contact", noState: "Not chosen",
    wrongGstin: "This GSTIN has a mistake in it, or is not complete.", longNumber: "GST allows up to 16 letters, digits, - and / here.", logo: "Add a logo", keep: "Remember my details in this browser", kept: "Saved in this browser only. Turn this off to delete them.",
    place: "Place of supply", placeUsual: "State of the customer", delivery: "Deliver to, if it is another address",
    item: (n: number) => `Item ${n}`, text: "Description", code: "HSN or SAC", quantity: "Quantity", unit: "Unit", price: "Price (₹)", discount: "Discount %", rate: "GST %", add: "Add an item", remove: (n: number) => `Remove item ${n}`, wrongNumber: "Type a number",
    rates: "Since September 2025 most rates are 5, 18 or 40%, and 3% for gold. Check the one for what you sell.",
    withTax: "With GST", reverse: "Customer pays the tax (reverse charge)", round: "Round the total to whole rupees", method: "Paid by", methodExample: "UPI, cash, bank transfer", payment: "How to pay", paymentExample: "Bank account or UPI ID", notes: "Notes and terms",
    copyFor: "Mark this copy", copies: { "": "No mark", "Original for recipient": "Original for recipient", "Duplicate for transporter": "Duplicate for transporter", "Triplicate for supplier": "Triplicate for supplier" },
    save: "Download PDF", empty: "Your document appears here", missing: { seller: "Type the name of your business.", number: "Type a number for this document.", date: "Choose a date.", state: "Choose your state and that of the customer.", items: "Add an item with a description, quantity and price.", line: (n: number) => `Item ${n} is not complete.` },
    preview: "Preview", page: (n: number) => `Page ${n}`, pictures: "Some words are in a script that is saved as a picture. They look right, but cannot be searched or copied in the PDF.", check: "This is a help, not tax advice. Check the result with the rules for your business.",
    words: {
      titles: { tax: "TAX INVOICE", plain: "INVOICE", supply: "BILL OF SUPPLY", receipt: "RECEIPT" }, number: "Number", date: "Date", due: "Due date", place: "Place of supply", reverse: "Reverse charge", yes: "Yes", no: "No", gstin: "GSTIN", state: "State", code: "code",
      from: "From", to: "Bill to", receivedFrom: "Received from", delivery: "Deliver to", item: "Description", hsn: "HSN/SAC", quantity: "Quantity", price: "Price", discount: "Discount", taxable: "Taxable value", amount: "Amount", rate: "GST",
      cgst: "CGST", sgst: "SGST", utgst: "UTGST", igst: "IGST", tax: "Tax", before: "Subtotal", rounding: "Rounding", total: "Total", received: "Received", byBuyer: "(payable by customer)", rupees: "Rupees", paise: "and {} paise", only: "only",
      payment: "Payment", method: "Paid by", notes: "Notes", sign: "For", signer: "Authorised signatory", page: "Page {n} of {total}",
      numbers: {
        small: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"],
        tens: ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"], hundred: "hundred", large: [[10_000_000, "crore"], [100_000, "lakh"], [1000, "thousand"]],
      },
    },
  },
  video: {
    cantShow: "This browser cannot play this video. The tool works all the same.", part: "Part to keep", playPart: "Play this part", noSound: "This video has no sound.",
    begins: (time: string) => `The cut begins at ${time}. A video can only begin at certain pictures without being written again, and this is the last one before your start.`, exact: "Cut exactly at your start and end.",
    trim: "Trim video", mute: "Remove the sound", same: "The picture is not written again, so it keeps its quality.",
  },
  screen: {
    start: "Start recording", again: "Record again", stop: "Stop", waiting: "Choose what to share…", finishing: "Finishing…", recording: "Recording", ready: "Your recording",
    microphone: "Record my microphone", sound: "Record the sound of the computer", soundHelp: "You also have to allow it in the window that opens. Most browsers offer it for a tab.",
    intro: "Record your screen", how: (minutes: number, microphone: boolean) => `Your browser asks what to share${microphone ? ", and for the microphone" : ""}. A recording can be up to ${minutes} minutes long.`,
    cant: "This browser cannot record the screen", cantHelp: "Phones and tablets do not let websites do this. Use a computer, or the recorder that is built into your phone.",
    refused: "Nothing was shared, so nothing was recorded.", silent: "The recording has no sound of the computer, since it was not shared.", ended: "The recording reached its limit, and was stopped there.", broke: "The browser stopped the recording early. This is what it has.",
    trim: "Trim it", name: "Screen recording", download: "Download",
  },
  json: {
    input: "Your JSON", output: "Result", hint: "Paste JSON here, or drop a file", empty: "The formatted JSON appears here", name: "formatted.json",
    spaces: "Spaces", indents: { "  ": "2 spaces", "    ": "4 spaces", "\t": "Tabs", "": "One line" }, sort: "Sort by name", valid: "Valid JSON",
    place: (line: number, column: number) => `Line ${line}, letter ${column}`, wrong: "This is not valid JSON",
    problems: {
      ends: "The text ends too early. A bracket or quotation mark may still be open.", value: "A value is missing here, or is not one that JSON knows.", comma: "A comma or a closing bracket is missing here.",
      "last-comma": "There is a comma behind the last entry. JSON does not allow that.", colon: "A colon is missing behind the name.", key: "A name in quotation marks is missing here.", quotes: "JSON needs straight double quotation marks here.",
      comment: "JSON does not allow comments.", text: "There is a line break, a tab or an unknown \\ sign inside a text.", number: "This number is not written the way JSON needs it.", more: "There is more text behind the end of the JSON.",
      deep: "This is nested too deeply.", large: "The result would be too large. Try one line.",
    } satisfies Record<JsonProblem, string>,
  },
  base64: {
    mode: "What to do", modes: { encode: "Encode", decode: "Decode" }, plain: "Text or file", encoded: "Base64", hint: { encode: "Type or paste text, or drop any file", decode: "Paste Base64 here" }, empty: "The result appears here",
    safe: "For web addresses (- and _)", address: "As a data address, for HTML and CSS", wrongLetter: (letter: string) => `“${letter}” does not belong in Base64.`, wrongEnd: "A part is missing. This Base64 is not complete.",
    file: (kind: string, size: string) => `This is a file, not text: ${kind}, ${size}.`, unknown: "unknown type", picture: "The decoded picture", name: "base64.txt", decoded: "decoded", tooLarge: "Files can have up to 100 MB here.", working: "Encoding…",
  },
  jwt: {
    input: "Your token", hint: "Paste a token that begins with eyJ", empty: "What is in the token appears here", wrong: "This is not a JWT. It has three parts with a dot between them.",
    careful: "This does not check the signature, so it does not show whether the token is real. Do not trust it because it can be read here.",
    header: "Header", payload: "Payload", encrypted: "The content of this token is encrypted, so only its header can be read.", none: "This token says that it is not signed at all.",
    times: { iat: "Issued", nbf: "Valid from", exp: "Expires" }, expired: "Expired", notYet: "Not valid yet", running: "Not expired",
  },
  hash: {
    input: "Text or file", hint: "Type or paste text, or drop any file", empty: "The hashes appear here", output: "Hashes", weak: "Not safe for security", compare: "Compare with", compareHint: "Paste a hash to check",
    same: (name: string) => `It matches the ${name} hash.`, different: "It matches none of these hashes.", working: "Reading the file…",
  },
  regex: {
    pattern: "Pattern", example: "(\\w+)@(\\w+\\.com)", flags: "Options", flagNames: { g: "All matches", i: "Ignore case", m: "^ and $ per line", s: "Dot matches line breaks", u: "Unicode" },
    text: "Text to search", hint: "Paste the text to search, or drop a file", found: (n: string, more: boolean) => `${more ? "More than " : ""}${n} ${n === "1" && !more ? "match" : "matches"}`, none: "No match", empty: "Matches appear here", result: "Matches",
    mode: "Result", modes: { find: "Find", replace: "Replace" }, replacement: "Replace with", replacementHelp: "$1 stands for the first group, $& for the whole match.", replaced: "Text after replacing", name: "replaced.txt",
    invalid: (why: string) => `This pattern is not valid: ${why}.`, line: (n: number) => `Line ${n}`, group: (name: string) => `Group ${name}`, notUsed: "not used", nothing: "nothing",
    listed: (n: number) => `The first ${n} are listed.`, rules: "The rules of JavaScript apply.", tooLong: "The text to search can have up to 1 million letters.",
  },
  password: {
    kind: "What to make", kinds: { password: "Password", pin: "PIN" }, length: "Length", letters: "Letters", sets: { upper: "A–Z", lower: "a–z", digits: "0–9", symbols: "!#$%" }, clear: "Without letters that look alike (I, l, 1, O, 0)", count: "How many", again: "Generate again", copyAll: "Copy all",
    strength: { weak: "Weak", fair: "Fair", strong: "Strong", best: "Very strong" }, bits: (n: number) => `${n} bits`, yours: "Your passwords", copy: (n: number) => `Copy password ${n}`, kept: "These are not saved anywhere. Keep them in a password manager.", choose: "Choose at least one kind of letters.",
    pinHelp: "A PIN is only safe where wrong tries are limited, such as on a phone or a bank card.",
  },
} as const;
