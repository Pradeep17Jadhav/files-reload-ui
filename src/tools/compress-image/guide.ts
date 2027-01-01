import type { Guide } from "../guide";

export default {
  title: "Compress image to 50 KB or 100 KB, free",
  how: "How to compress an image",
  steps: [
    "Drop one or more pictures on the page.",
    "Move the quality slider, or press “To a file size” and pick a limit such as 50 KB.",
    "Press “Compress”, compare before and after, and download the smaller pictures.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, AVIF, HEIC and more, several at once"],
    ["Saves", "The same format, or another such as WebP or JPG"],
    ["Common limits", "20, 50, 100, 200 and 500 KB, 1 and 2 MB, or your own"],
  ],
  questions: [
    ["How do I compress a JPG to 50 KB?", "Press “To a file size” and choose 50 KB. If quality alone is not enough, the picture is also made a little smaller in pixels, unless you turn that off."],
    ["Why does my PNG hardly get smaller?", "PNG never loses quality, so it can only shrink a little. Save it as WebP or JPG to make it much smaller."],
    ["Will I see a difference?", "At the usual quality of 75, most photos look the same. Drag the line in the preview to compare them closely."],
    ["Can I compress many photos at once?", "Yes. Drop them together, and download the results as one ZIP."],
  ],
  related: ["resize-image", "convert-image", "compress-pdf", "crop-image"],
} satisfies Guide;
