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
    ["Can I compress a PNG?", "Yes, and clear areas stay clear. Below a quality of 100 it is saved with fewer colors, up to 256, which often makes it less than half as large. With 100 every color stays, but it shrinks little."],
    ["Will I see a difference?", "At the usual quality of 75, most photos look the same. Drag the line in the preview to compare them closely."],
    ["Can I compress many photos at once?", "Yes. Drop them together, and download the results as one ZIP."],
    ["Which format gives the smallest picture?", "AVIF, and then WebP. JPG is a bit larger, but opens everywhere, so take it for forms and older programs."],
    ["How do I make a photo smaller for an online application?", "Read the limit on the form, press “To a file size” and choose it or a smaller one. Save as JPG if the form does not say otherwise."],
    ["Does compressing change the width and height?", "Not with the quality slider. With a file size as the goal, the picture can also lose some pixels, unless you turn that off."],
  ],
  related: ["resize-image", "convert-image", "compress-pdf", "crop-image"],
} satisfies Guide;
