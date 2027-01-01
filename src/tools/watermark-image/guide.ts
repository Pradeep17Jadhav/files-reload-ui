import type { Guide } from "../guide";

export default {
  title: "Watermark image with text or logo, free",
  how: "How to add a watermark to photos",
  steps: [
    "Drop one or more pictures on the page.",
    "Type your name, or choose a picture of your logo.",
    "Set its size, place, angle and opacity, and press “Add watermark”.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Watermarks", "Text of up to 120 letters, or a picture"],
    ["Place", "Anywhere on the picture, or repeated over all of it"],
  ],
  questions: [
    ["Can I watermark a hundred photos at once?", "Yes. Drop them together. The mark grows with each photo, so it looks the same on all."],
    ["How do I make it hard to remove?", "Turn on “Repeat over the whole area”. A small mark in a corner can simply be cropped away."],
    ["How do I write the © sign?", "It is in the example text, so you can copy it from here: ©. Follow it with your name and the year."],
    ["Where should I put my watermark?", "Close to the main thing in the picture, since a mark at the edge can be cropped away. A low opacity keeps it from disturbing."],
    ["Which logo file works best?", "A PNG, WebP or SVG with a clear background. A JPG brings its white box along."],
    ["Can I watermark photos without uploading them?", "Yes. The mark is added in your browser, and the photos never leave your device. Your originals stay without a mark."],
  ],
  related: ["watermark-pdf", "compress-image", "resize-image", "remove-metadata"],
} satisfies Guide;
